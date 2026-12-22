/* =============================================================================
   Cafetería Origen — lógica del panel de administración (consumiendo GraphQL)
   ============================================================================= */
(function () {
  'use strict';

  var consultar = window.OrigenGraphQL.consultar;
  var subirImagenRest = window.OrigenGraphQL.subirImagenRest;

  var ESTADOS_PEDIDO = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];
  var ROLES_USUARIO = ['CLIENTE', 'MOZO', 'BARISTA', 'ADMIN'];
  var VISTAS_PERMITIDAS = ['resumen', 'pedidos', 'productos', 'reportes', 'usuarios', 'herramientas'];

  /* Operaciones con nombre y campos estrictamente necesarios.
     La lista de pedidos NO pide items para evitar sobre-lectura. */
  var OP_YO = 'query ObtenerSesionActual { yo { id usuario rol } }';

  var OP_LOGIN =
    'mutation IniciarSesionPanel($usuario: String!, $contrasena: String!) {' +
    '  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }' +
    '}';

  var OP_LOGOUT = 'mutation CerrarSesionPanel { logout }';

  var OP_LISTAR_PEDIDOS =
    'query ListarPedidosPanel {' +
    '  pedidos {' +
    '    id' +
    '    estado' +
    '    total' +
    '    creadoEn' +
    '    mesa { numero }' +
    '  }' +
    '}';

  var OP_CAMBIAR_ESTADO =
    'mutation CambiarEstadoPanel($id: ID!, $estado: EstadoPedido!) {' +
    '  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }' +
    '}';

  var OP_LISTAR_PRODUCTOS_PANEL =
    'query ListarProductosPanel {' +
    '  productos {' +
    '    id' +
    '    nombre' +
    '    tipo' +
    '    tamanio' +
    '    gramosCafe' +
    '    precio' +
    '    variedad { nombre }' +
    '  }' +
    '}';

  var OP_REPORTE_ORIGEN =
    'query ConsultarReportePorOrigen($desde: String, $hasta: String) {' +
    '  reportePorOrigen(desde: $desde, hasta: $hasta) {' +
    '    origen' +
    '    unidades' +
    '    facturado' +
    '  }' +
    '}';

  var OP_LISTAR_USUARIOS =
    'query ListarUsuariosAdmin {' +
    '  usuarios { id usuario rol }' +
    '}';

  var OP_CAMBIAR_ROL =
    'mutation CambiarRolUsuario($usuarioId: ID!, $rol: Rol!) {' +
    '  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }' +
    '}';

  var OP_PROBAR_CONEXION =
    'mutation ProbarConexionProveedor($host: String!) {' +
    '  probarConexion(host: $host)' +
    '}';

  var usuario = null;

  function $(sel) {
    return document.querySelector(sel);
  }
  function $$(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  }

  function money(valor) {
    return Number(valor || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  function crearEl(tag, attrs, hijos) {
    var nodo = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (clave) {
        var valor = attrs[clave];
        if (valor === undefined || valor === null || valor === false) return;
        if (clave === 'className') {
          nodo.className = String(valor);
        } else if (clave === 'value') {
          nodo.value = String(valor);
        } else if (clave === 'selected') {
          nodo.selected = Boolean(valor);
        } else {
          nodo.setAttribute(clave, String(valor));
        }
      });
    }
    if (hijos !== undefined && hijos !== null) {
      var lista = Array.isArray(hijos) ? hijos : [hijos];
      lista.forEach(function (hijo) {
        if (hijo === undefined || hijo === null || hijo === false) return;
        if (typeof hijo === 'string' || typeof hijo === 'number') {
          nodo.appendChild(document.createTextNode(String(hijo)));
        } else {
          nodo.appendChild(hijo);
        }
      });
    }
    return nodo;
  }

  function feedback(caja, mensaje, ok) {
    if (!caja) return;
    caja.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    caja.textContent = String(mensaje == null ? '' : mensaje);
  }

  function iniciarSesion(evento) {
    evento.preventDefault();
    var caja = $('#login-feedback');
    caja.className = 'form-feedback';

    consultar(OP_LOGIN, {
      usuario: $('#login-usuario').value,
      contrasena: $('#login-password').value,
    })
      .then(function (data) {
        var u = data.login;
        if (u.rol !== 'ADMIN') {
          consultar(OP_LOGOUT).catch(function () {});
          feedback(caja, 'El panel de administración exige rol ADMIN.', false);
          return;
        }
        usuario = u;
        mostrarPanel();
      })
      .catch(function (err) {
        feedback(caja, 'No pudimos iniciar sesión: ' + (err.message || 'error desconocido'), false);
      });
  }

  function cerrarSesion() {
    consultar(OP_LOGOUT)
      .catch(function () {})
      .then(function () {
        usuario = null;
        $('#vista-login').hidden = false;
        $('#vista-panel').hidden = true;
        $('#admin-user').replaceChildren();
      });
  }

  function mostrarPanel() {
    $('#vista-login').hidden = true;
    $('#vista-panel').hidden = false;
    $('#admin-user').replaceChildren(
      document.createTextNode('Sesión de '),
      crearEl('strong', null, usuario.usuario || ''),
      document.createTextNode(' · rol: '),
      crearEl('strong', null, usuario.rol || '')
    );
    $('#panel-bienvenida').textContent = 'Hola, ' + usuario.usuario;
    cargarTodo();
  }

  function cargarTodo() {
    cargarPedidosYResumen();
    cargarProductos();
    cargarReportes();
    cargarUsuarios();
  }

  function renderKpis(contenedor, kpis) {
    if (!contenedor) return;
    var nodos = kpis.map(function (k) {
      return crearEl('div', { className: 'kpi' }, [
        crearEl('div', { className: 'kpi-label' }, k.label),
        crearEl('div', { className: 'kpi-value' }, String(k.value == null ? '' : k.value)),
      ]);
    });
    contenedor.replaceChildren.apply(contenedor, nodos);
  }

  function renderTablaPedidos(contenedor, filas, conAcciones) {
    if (!contenedor) return;
    if (!filas || filas.length === 0) {
      contenedor.replaceChildren(crearEl('p', { className: 'empty' }, 'No hay pedidos.'));
      return;
    }

    var encabezados = [
      crearEl('th', null, '#'),
      crearEl('th', null, 'Mesa'),
      crearEl('th', null, 'Estado'),
      crearEl('th', { className: 'num' }, 'Total'),
      crearEl('th', null, 'Fecha'),
    ];
    if (conAcciones) encabezados.push(crearEl('th', null, 'Acciones'));

    var thead = crearEl('thead', null, [crearEl('tr', null, encabezados)]);

    var cuerpoFilas = filas.map(function (p) {
      var estadoSeguro = ESTADOS_PEDIDO.indexOf(p.estado) !== -1 ? p.estado : '';
      var claseBadge = estadoSeguro ? 'badge badge-' + estadoSeguro.toLowerCase() : 'badge';

      var celdas = [
        crearEl('td', null, String(p.id == null ? '' : p.id)),
        crearEl('td', null, p.mesa ? 'Mesa ' + p.mesa.numero : 'Barra'),
        crearEl('td', null, [crearEl('span', { className: claseBadge }, String(p.estado || ''))]),
        crearEl('td', { className: 'num' }, money(p.total)),
        crearEl('td', null, new Date(p.creadoEn).toLocaleString('es-AR')),
      ];

      if (conAcciones) {
        var opciones = ESTADOS_PEDIDO.map(function (e) {
          return crearEl('option', { value: e, selected: e === p.estado }, e);
        });
        var select = crearEl(
          'select',
          { 'data-pedido': String(p.id), className: 'sel-estado' },
          opciones
        );
        if (estadoSeguro) select.value = estadoSeguro;
        celdas.push(crearEl('td', null, [select]));
      }

      return crearEl('tr', null, celdas);
    });

    contenedor.replaceChildren(thead, crearEl('tbody', null, cuerpoFilas));
  }

  function cargarPedidosYResumen() {
    return consultar(OP_LISTAR_PEDIDOS)
      .then(function (data) {
        var pedidos = (data && data.pedidos) || [];
        renderTablaPedidos($('#tabla-pedidos'), pedidos, true);
        renderTablaPedidos($('#tabla-ultimos'), pedidos.slice(0, 5), false);

        var activos = pedidos.filter(function (p) {
          return p.estado !== 'CANCELADO';
        });
        var facturado = activos.reduce(function (acc, p) {
          return acc + Number(p.total || 0);
        }, 0);

        renderKpis($('#kpis'), [
          { label: 'Facturación activa', value: money(facturado) },
          { label: 'Pedidos listados', value: pedidos.length },
        ]);
      })
      .catch(function () {});
  }

  function cambiarEstado(evento) {
    var select = evento.target.closest('.sel-estado');
    if (!select) return;
    var id = select.getAttribute('data-pedido');

    consultar(OP_CAMBIAR_ESTADO, { id: String(id), estado: select.value })
      .then(function () {
        cargarPedidosYResumen();
      })
      .catch(function (err) {
        alert('No se pudo cambiar el estado: ' + (err.message || 'error'));
        cargarPedidosYResumen();
      });
  }

  function cargarProductos() {
    return consultar(OP_LISTAR_PRODUCTOS_PANEL)
      .then(function (data) {
        var productos = (data && data.productos) || [];
        var thead = crearEl('thead', null, [
          crearEl('tr', null, [
            crearEl('th', null, '#'),
            crearEl('th', null, 'Nombre'),
            crearEl('th', null, 'Tipo'),
            crearEl('th', null, 'Origen'),
            crearEl('th', null, 'Gramos'),
            crearEl('th', { className: 'num' }, 'Precio'),
          ]),
        ]);

        var cuerpoFilas = productos.map(function (p) {
          return crearEl('tr', null, [
            crearEl('td', null, String(p.id == null ? '' : p.id)),
            crearEl('td', null, p.nombre || ''),
            crearEl('td', null, p.tipo || ''),
            crearEl('td', null, (p.variedad && p.variedad.nombre) || '—'),
            crearEl('td', null, p.gramosCafe != null ? p.gramosCafe + ' g' : '—'),
            crearEl('td', { className: 'num' }, money(p.precio)),
          ]);
        });

        $('#tabla-productos').replaceChildren(thead, crearEl('tbody', null, cuerpoFilas));
      })
      .catch(function () {});
  }

  function subirArchivo(evento) {
    evento.preventDefault();
    var caja = $('#upload-feedback');
    var input = $('#archivo-subida');
    if (!input.files || !input.files[0]) {
      feedback(caja, 'Elegí un archivo primero.', false);
      return;
    }

    var archivo = input.files[0];
    var lector = new FileReader();

    lector.onload = function () {
      var base64 = String(lector.result).split(',')[1] || '';
      subirImagenRest(archivo.name, base64)
        .then(function (data) {
          feedback(caja, 'Archivo subido a ' + data.url, true);
        })
        .catch(function (err) {
          feedback(caja, 'No se pudo subir: ' + (err.message || 'error desconocido'), false);
        });
    };

    lector.readAsDataURL(archivo);
  }

  function cargarReportes() {
    return consultar(OP_REPORTE_ORIGEN, {})
      .then(function (data) {
        var filas = (data && data.reportePorOrigen) || [];
        var totalFacturado = filas.reduce(function (acc, r) {
          return acc + Number(r.facturado || 0);
        }, 0);
        var totalUnidades = filas.reduce(function (acc, r) {
          return acc + Number(r.unidades || 0);
        }, 0);

        renderKpis($('#kpis-reportes'), [
          { label: 'Facturado en cafés de origen', value: money(totalFacturado) },
          { label: 'Unidades vendidas', value: totalUnidades },
          { label: 'Orígenes con ventas', value: filas.length },
        ]);

        renderTablaReporte(filas);
      })
      .catch(function () {});
  }

  function renderTablaReporte(filas) {
    var thead = crearEl('thead', null, [
      crearEl('tr', null, [
        crearEl('th', null, 'Origen'),
        crearEl('th', { className: 'num' }, 'Unidades'),
        crearEl('th', { className: 'num' }, 'Facturado'),
      ]),
    ]);
    var trs = filas.map(function (v) {
      return crearEl('tr', null, [
        crearEl('td', null, v.origen || ''),
        crearEl('td', { className: 'num' }, String(v.unidades == null ? 0 : v.unidades)),
        crearEl('td', { className: 'num' }, money(v.facturado)),
      ]);
    });
    $('#tabla-ventas').replaceChildren(thead, crearEl('tbody', null, trs));
  }

  function consultarVentas() {
    var caja = $('#reporte-feedback');
    var filtroTexto = ($('#reporte-variedad').value || '').trim().toLowerCase();

    consultar(OP_REPORTE_ORIGEN, {})
      .then(function (data) {
        var filas = (data && data.reportePorOrigen) || [];
        if (filtroTexto) {
          filas = filas.filter(function (f) {
            return String(f.origen || '').toLowerCase() === filtroTexto;
          });
        }
        renderTablaReporte(filas);
        feedback(caja, 'Reporte actualizado por GraphQL.', true);
      })
      .catch(function (err) {
        feedback(caja, 'Error: ' + (err.message || 'desconocido'), false);
      });
  }

  function cargarUsuarios() {
    return consultar(OP_LISTAR_USUARIOS)
      .then(function (data) {
        var usuarios = (data && data.usuarios) || [];
        var thead = crearEl('thead', null, [
          crearEl('tr', null, [
            crearEl('th', null, '#'),
            crearEl('th', null, 'Usuario'),
            crearEl('th', null, 'Rol'),
            crearEl('th', null, 'Acciones'),
          ]),
        ]);

        var filas = usuarios.map(function (u) {
          var opciones = ROLES_USUARIO.map(function (r) {
            return crearEl('option', { value: r, selected: r === u.rol }, r);
          });
          var select = crearEl(
            'select',
            { 'data-usuario': String(u.id), className: 'sel-rol' },
            opciones
          );
          if (ROLES_USUARIO.indexOf(u.rol) !== -1) select.value = u.rol;

          return crearEl('tr', null, [
            crearEl('td', null, String(u.id == null ? '' : u.id)),
            crearEl('td', null, u.usuario || ''),
            crearEl('td', null, [
              crearEl(
                'span',
                { className: 'badge' + (u.rol === 'ADMIN' ? ' badge-admin' : '') },
                u.rol || ''
              ),
            ]),
            crearEl('td', null, [select]),
          ]);
        });

        $('#tabla-usuarios').replaceChildren(thead, crearEl('tbody', null, filas));
      })
      .catch(function () {});
  }

  function cambiarRol(evento) {
    var select = evento.target.closest('.sel-rol');
    if (!select) return;
    var id = select.getAttribute('data-usuario');

    consultar(OP_CAMBIAR_ROL, { usuarioId: String(id), rol: select.value })
      .then(function () {
        cargarUsuarios();
      })
      .catch(function (err) {
        alert('No se pudo actualizar el rol: ' + (err.message || 'error'));
        cargarUsuarios();
      });
  }

  function probarConexion(evento) {
    evento.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';

    consultar(OP_PROBAR_CONEXION, { host: $('#conexion-host').value })
      .then(function (data) {
        salida.textContent = data.probarConexion
          ? 'Conexión exitosa con el host autorizado.'
          : 'El host autorizado no respondió al ping.';
      })
      .catch(function (err) {
        salida.textContent = 'Error: ' + (err.message || 'desconocido');
      });
  }

  function seleccionarVista(vista) {
    $$('.tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-vista') === vista);
    });
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === vista);
    });
  }

  function activarTab(evento) {
    var tab = evento.target.closest('.tab');
    if (!tab) return;
    var vista = tab.getAttribute('data-vista');
    if (vista) seleccionarVista(vista);
  }

  function init() {
    var params = new URLSearchParams(window.location.search);
    var objetivo = params.get('vista');
    var vistasDom = $$('.tab')
      .map(function (t) {
        return t.getAttribute('data-vista');
      })
      .filter(Boolean);
    var listaVistas = vistasDom.length > 0 ? vistasDom : VISTAS_PERMITIDAS;
    if (objetivo && listaVistas.indexOf(objetivo) !== -1) {
      $('#panel-bienvenida').textContent = 'Panel ' + objetivo;
      seleccionarVista(objetivo);
    }

    $('#form-login').addEventListener('submit', iniciarSesion);
    $('#btn-logout').addEventListener('click', cerrarSesion);
    $('#btn-refrescar').addEventListener('click', cargarTodo);
    $('#tabs').addEventListener('click', activarTab);
    $('#tabla-pedidos').addEventListener('change', cambiarEstado);
    if ($('#form-upload')) $('#form-upload').addEventListener('submit', subirArchivo);
    if ($('#btn-reporte-variedad')) $('#btn-reporte-variedad').addEventListener('click', consultarVentas);
    if ($('#tabla-usuarios')) $('#tabla-usuarios').addEventListener('change', cambiarRol);
    if ($('#form-conexion')) $('#form-conexion').addEventListener('submit', probarConexion);

    consultar(OP_YO)
      .then(function (data) {
        if (data && data.yo && data.yo.rol === 'ADMIN') {
          usuario = data.yo;
          mostrarPanel();
        }
      })
      .catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
