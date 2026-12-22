/* =============================================================================
   Cafetería Origen — pantalla de cola de la barra (barra.html)
   Trae PENDIENTE y EN_PREPARACION con sus ítems y mesa en UNA sola consulta,
   permite avanzar estados y se actualiza automáticamente cada 10 segundos.
   ============================================================================= */
(function () {
  'use strict';

  var consultar = window.OrigenGraphQL.consultar;
  var INTERVALO_REFRESCO_MS = 10000;
  var ROLES_BARRA = ['BARISTA', 'ADMIN'];

  var OP_SESION_BARRA = 'query SesionBarra { yo { id usuario rol } }';

  var OP_LOGIN_BARRA =
    'mutation LoginBarra($usuario: String!, $contrasena: String!) {' +
    '  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }' +
    '}';

  var OP_LOGOUT_BARRA = 'mutation LogoutBarra { logout }';

  var OP_COLA_BARRA =
    'query ObtenerColaBarra {' +
    '  pendientes: pedidos(estado: PENDIENTE) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    creadoEn' +
    '    mesa { numero }' +
    '    items { cantidad subtotal producto { nombre tamanio } }' +
    '  }' +
    '  enPreparacion: pedidos(estado: EN_PREPARACION) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    creadoEn' +
    '    mesa { numero }' +
    '    items { cantidad subtotal producto { nombre tamanio } }' +
    '  }' +
    '}';

  var OP_AVANZAR_ESTADO =
    'mutation AvanzarEstadoBarra($id: ID!, $estado: EstadoPedido!) {' +
    '  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }' +
    '}';

  var temporizadorCola = null;

  function $(sel) {
    return document.querySelector(sel);
  }

  function crearEl(tag, attrs, hijos) {
    var nodo = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (clave) {
        var valor = attrs[clave];
        if (valor === undefined || valor === null || valor === false) return;
        if (clave === 'className') {
          nodo.className = String(valor);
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

  function renderListaCola(contenedor, pedidos, estadoSiguiente, etiquetaBoton) {
    if (!pedidos || pedidos.length === 0) {
      contenedor.replaceChildren(crearEl('p', { className: 'empty' }, 'No hay pedidos en esta columna.'));
      return;
    }

    var tarjetas = pedidos.map(function (p) {
      var etiquetaMesa = p.mesa ? 'Mesa ' + p.mesa.numero : 'Para retirar en barra';

      var listaItems = crearEl(
        'ul',
        { className: 'summary-list' },
        (p.items || []).map(function (it) {
          var detalleProd =
            it.producto.nombre + (it.producto.tamanio ? ' (' + it.producto.tamanio + ')' : '');
          return crearEl('li', null, [
            crearEl('span', null, it.cantidad + ' × ' + detalleProd),
          ]);
        })
      );

      var botones = [
        crearEl(
          'button',
          {
            type: 'button',
            className: 'btn btn-primary btn-avanzar-pedido',
            'data-id': String(p.id),
            'data-estado': estadoSiguiente,
          },
          etiquetaBoton
        ),
      ];

      if (p.estado === 'PENDIENTE') {
        botones.push(
          crearEl(
            'button',
            {
              type: 'button',
              className: 'btn btn-ghost btn-avanzar-pedido',
              'data-id': String(p.id),
              'data-estado': 'CANCELADO',
            },
            'Cancelar'
          )
        );
      }

      return crearEl(
        'article',
        { className: 'card pedido-cola-item', 'data-pedido-id': String(p.id) },
        [
          crearEl('div', { className: 'product-top' }, [
            crearEl('strong', null, 'Pedido #' + p.id + ' · ' + etiquetaMesa),
            crearEl('span', { className: 'badge' }, p.estado),
          ]),
          listaItems,
          crearEl('div', { className: 'form-actions' }, botones),
        ]
      );
    });

    contenedor.replaceChildren.apply(contenedor, tarjetas);
  }

  function cargarCola() {
    return consultar(OP_COLA_BARRA)
      .then(function (data) {
        renderListaCola(
          $('#cola-pendientes'),
          data.pendientes || [],
          'EN_PREPARACION',
          'Pasar a EN_PREPARACION'
        );
        renderListaCola(
          $('#cola-en-preparacion'),
          data.enPreparacion || [],
          'LISTO',
          'Marcar LISTO'
        );
        $('#barra-ultima-actualizacion').textContent =
          'Última actualización: ' + new Date().toLocaleTimeString('es-AR') + ' (cada 10 s).';
      })
      .catch(function (err) {
        $('#barra-feedback').className = 'form-feedback is-error';
        $('#barra-feedback').textContent = 'No se pudo actualizar la cola: ' + (err.message || 'error');
      });
  }

  function iniciarPolling() {
    detenerPolling();
    temporizadorCola = setInterval(cargarCola, INTERVALO_REFRESCO_MS);
  }

  function detenerPolling() {
    if (temporizadorCola) {
      clearInterval(temporizadorCola);
      temporizadorCola = null;
    }
  }

  function mostrarVistaCola(u) {
    $('#barra-vista-login').hidden = true;
    $('#barra-vista-cola').hidden = false;
    $('#barra-usuario').replaceChildren(
      document.createTextNode('Barra activa: '),
      crearEl('strong', null, u.usuario + ' (' + u.rol + ')')
    );
    cargarCola();
    iniciarPolling();
  }

  function loginBarra(evento) {
    evento.preventDefault();
    var caja = $('#barra-login-feedback');
    caja.className = 'form-feedback';
    caja.textContent = 'Ingresando…';

    consultar(OP_LOGIN_BARRA, {
      usuario: $('#barra-login-usuario').value,
      contrasena: $('#barra-login-password').value,
    })
      .then(function (data) {
        var u = data.login;
        if (ROLES_BARRA.indexOf(u.rol) === -1) {
          consultar(OP_LOGOUT_BARRA).catch(function () {});
          caja.className = 'form-feedback is-error';
          caja.textContent = 'Se requiere rol BARISTA o ADMIN para operar la barra.';
          return;
        }
        caja.textContent = '';
        mostrarVistaCola(u);
      })
      .catch(function (err) {
        caja.className = 'form-feedback is-error';
        caja.textContent = err.message || 'Credenciales inválidas.';
      });
  }

  function logoutBarra() {
    detenerPolling();
    consultar(OP_LOGOUT_BARRA)
      .catch(function () {})
      .then(function () {
        $('#barra-vista-login').hidden = false;
        $('#barra-vista-cola').hidden = true;
        $('#barra-usuario').replaceChildren();
      });
  }

  function manejarClickCola(evento) {
    var btn = evento.target.closest('.btn-avanzar-pedido');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var nuevoEstado = btn.getAttribute('data-estado');

    consultar(OP_AVANZAR_ESTADO, { id: String(id), estado: nuevoEstado })
      .then(function () {
        $('#barra-feedback').className = 'form-feedback is-ok';
        $('#barra-feedback').textContent = 'Pedido #' + id + ' actualizado a ' + nuevoEstado + '.';
        cargarCola();
      })
      .catch(function (err) {
        $('#barra-feedback').className = 'form-feedback is-error';
        $('#barra-feedback').textContent = 'Error al cambiar estado: ' + (err.message || 'error');
      });
  }

  function init() {
    $('#form-barra-login').addEventListener('submit', loginBarra);
    $('#btn-barra-refrescar').addEventListener('click', cargarCola);
    $('#btn-barra-logout').addEventListener('click', logoutBarra);
    $('#barra-vista-cola').addEventListener('click', manejarClickCola);

    consultar(OP_SESION_BARRA)
      .then(function (data) {
        if (data && data.yo && ROLES_BARRA.indexOf(data.yo.rol) !== -1) {
          mostrarVistaCola(data.yo);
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
