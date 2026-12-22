/* =============================================================================
   Cafetería Origen — lógica del sitio público (consumiendo GraphQL)
   ============================================================================= */
(function () {
  'use strict';

  var CARRITO_KEY = 'origen.carrito';
  var consultar = window.OrigenGraphQL.consultar;

  /* Operaciones con nombre y sin interpolar valores del usuario.
     El menú pide únicamente los campos necesarios para la carta pública. */
  var OP_LISTAR_PRODUCTOS =
    'query ListarProductosMenu($filtro: FiltroProductos) {' +
    '  productos(filtro: $filtro) {' +
    '    id' +
    '    tipo' +
    '    nombre' +
    '    tamanio' +
    '    precio' +
    '    variedad { nombre descripcion }' +
    '  }' +
    '}';

  var OP_CREAR_PEDIDO =
    'mutation CrearPedido($input: NuevoPedidoInput!) {' +
    '  crearPedido(input: $input) {' +
    '    id' +
    '    estado' +
    '    total' +
    '    mesa { numero }' +
    '  }' +
    '}';

  var OP_LISTAR_RESENAS =
    'query ListarResenasPublicas {' +
    '  resenas {' +
    '    id' +
    '    autor' +
    '    texto' +
    '    puntaje' +
    '    creadaEn' +
    '  }' +
    '}';

  var OP_CREAR_RESENA =
    'mutation PublicarResena($texto: String!, $puntaje: Int!) {' +
    '  crearResena(texto: $texto, puntaje: $puntaje) {' +
    '    id' +
    '    autor' +
    '    texto' +
    '    puntaje' +
    '  }' +
    '}';

  var OP_SESION_SITIO = 'query SesionSitio { yo { id usuario rol } }';

  var OP_LOGIN_SITIO =
    'mutation LoginSitio($usuario: String!, $contrasena: String!) {' +
    '  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }' +
    '}';

  var OP_LOGOUT_SITIO = 'mutation LogoutSitio { logout }';

  var estado = {
    tipo: '',
    variedad: '',
    q: '',
    carrito: cargarCarrito(),
  };

  function $(sel) {
    return document.querySelector(sel);
  }

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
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

  function guardarCarrito() {
    try {
      localStorage.setItem(CARRITO_KEY, JSON.stringify(estado.carrito));
    } catch (_e) {
      /* almacenamiento no disponible */
    }
  }

  function cargarCarrito() {
    try {
      return JSON.parse(localStorage.getItem(CARRITO_KEY)) || [];
    } catch (_e) {
      return [];
    }
  }

  function construirFiltroVariables() {
    var filtro = {};
    if (estado.tipo) filtro.tipo = estado.tipo;
    if (estado.variedad) filtro.origen = estado.variedad;
    if (estado.q) filtro.texto = estado.q;
    return { filtro: filtro };
  }

  function cargarProductos() {
    return consultar(OP_LISTAR_PRODUCTOS, construirFiltroVariables())
      .then(function (data) {
        var productos = (data && data.productos) || [];
        renderProductos(productos);
        renderResultado(productos.length);
      })
      .catch(function (err) {
        renderErrorProductos(err && err.message);
      });
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');

    if (!productos || productos.length === 0) {
      grid.replaceChildren(
        crearEl('p', { className: 'empty' }, 'No encontramos productos con esos filtros.')
      );
      return;
    }

    var tarjetas = productos.map(function (p) {
      window.__productos[p.id] = p;

      var tags = [crearEl('span', { className: 'tag' }, p.tipo || '')];
      if (p.variedad && p.variedad.nombre) {
        tags.push(crearEl('span', { className: 'tag tag-origen' }, p.variedad.nombre));
      }
      if (p.tamanio) {
        tags.push(crearEl('span', { className: 'tag' }, p.tamanio));
      }

      var descripcion =
        p.variedad && p.variedad.descripcion
          ? p.variedad.descripcion
          : 'Preparación artesanal del día.';

      return crearEl('article', { className: 'product-card' }, [
        crearEl('div', { className: 'product-top' }, [
          crearEl('h3', { className: 'product-name' }, p.nombre || ''),
          crearEl('span', { className: 'product-price' }, money(p.precio)),
        ]),
        crearEl('div', { className: 'product-tags' }, tags),
        crearEl('p', { className: 'product-desc' }, descripcion),
        crearEl(
          'button',
          { className: 'btn btn-ghost btn-agregar', 'data-id': String(p.id) },
          'Agregar'
        ),
      ]);
    });

    grid.replaceChildren.apply(grid, tarjetas);
  }

  function renderResultado(total) {
    var el = $('#resultado-busqueda');
    if (estado.q) {
      el.replaceChildren(
        document.createTextNode('Resultados para '),
        crearEl('strong', null, String(estado.q)),
        document.createTextNode(' — ' + total + ' producto(s)')
      );
    } else {
      el.textContent = total + ' producto(s) en el menú';
    }
  }

  function renderErrorProductos(mensaje) {
    $('#productos-grid').replaceChildren(
      crearEl(
        'p',
        { className: 'empty' },
        'No se pudo cargar el menú: ' + (mensaje || 'error desconocido')
      )
    );
  }

  function agregarAlCarrito(productoId) {
    var existente = null;
    for (var i = 0; i < estado.carrito.length; i++) {
      if (String(estado.carrito[i].id) === String(productoId)) {
        existente = estado.carrito[i];
      }
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      var prod = window.__productos[productoId];
      estado.carrito.push({
        id: String(productoId),
        nombre: prod ? prod.nombre : 'Producto',
        precio: prod ? prod.precio : 0,
        cantidad: 1,
      });
    }
    guardarCarrito();
    renderCarrito();
  }

  function cambiarCantidad(indice, delta) {
    var item = estado.carrito[indice];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function quitarDelCarrito(indice) {
    estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function renderCarrito() {
    var cont = $('#carrito');
    var lista = $('#resumen-carrito');
    var total = 0;

    if (estado.carrito.length === 0) {
      cont.replaceChildren(crearEl('p', { className: 'empty' }, 'El carrito está vacío.'));
      lista.replaceChildren();
      $('#resumen-total').textContent = money(0);
      return;
    }

    var nodosCarrito = estado.carrito.map(function (item, i) {
      var subtotal = item.precio * item.cantidad;
      total += subtotal;

      return crearEl('div', { className: 'cart-item' }, [
        crearEl('div', null, [
          crearEl('div', { className: 'cart-item-name' }, item.nombre || ''),
          crearEl('div', { className: 'cart-item-meta' }, money(item.precio) + ' c/u'),
        ]),
        crearEl('div', { className: 'qty-control' }, [
          crearEl('button', { type: 'button', 'data-acc': 'menos', 'data-i': String(i) }, '\u2212'),
          crearEl('span', null, String(item.cantidad)),
          crearEl('button', { type: 'button', 'data-acc': 'mas', 'data-i': String(i) }, '+'),
        ]),
        crearEl('div', null, [
          crearEl('div', { className: 'cart-item-price' }, money(subtotal)),
          crearEl(
            'button',
            { type: 'button', className: 'link-danger', 'data-acc': 'quitar', 'data-i': String(i) },
            'Quitar'
          ),
        ]),
      ]);
    });

    var nodosResumen = estado.carrito.map(function (item) {
      return crearEl('li', null, [
        crearEl('span', null, (item.nombre || '') + ' × ' + item.cantidad),
        crearEl('span', null, money(item.precio * item.cantidad)),
      ]);
    });

    cont.replaceChildren.apply(cont, nodosCarrito);
    lista.replaceChildren.apply(lista, nodosResumen);
    $('#resumen-total').textContent = money(total);
  }

  function enviarPedido(evento) {
    evento.preventDefault();
    var feedback = $('#pedido-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Enviando…';

    var mesaTexto = ($('#pedido-mesa').value || '').trim();
    var mesaId = mesaTexto ? Number(mesaTexto) : null;
    if (mesaTexto && (!Number.isInteger(mesaId) || mesaId <= 0)) {
      feedback.className = 'form-feedback is-error';
      feedback.textContent = 'Ingresá un número de mesa válido o dejalo vacío para retirar en barra.';
      return;
    }

    var input = {
      mesaId: mesaId,
      items: estado.carrito.map(function (item) {
        return { productoId: String(item.id), cantidad: Number(item.cantidad) };
      }),
    };

    consultar(OP_CREAR_PEDIDO, { input: input })
      .then(function (data) {
        var creado = data.crearPedido;
        var destino = creado.mesa ? 'la mesa ' + creado.mesa.numero : 'la barra';
        feedback.className = 'form-feedback is-ok';
        feedback.textContent =
          '¡Pedido #' +
          creado.id +
          ' recibido (' +
          creado.estado +
          ')! Total ' +
          money(creado.total) +
          '. Te esperamos en ' +
          destino +
          '.';
        estado.carrito = [];
        guardarCarrito();
        renderCarrito();
        $('#form-pedido').reset();
      })
      .catch(function (err) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No pudimos enviar el pedido: ' + (err.message || 'error desconocido');
      });
  }

  function cargarResenas() {
    return consultar(OP_LISTAR_RESENAS)
      .then(function (data) {
        var cont = $('#lista-resenas');
        var lista = (data && data.resenas) || [];
        if (lista.length === 0) {
          cont.replaceChildren(
            crearEl('p', { className: 'empty' }, 'Todavía no hay reseñas. ¡Sé el primero!')
          );
          return;
        }

        var nodosResenas = lista.map(function (c) {
          var estrellas = '';
          for (var i = 0; i < Number(c.puntaje || 0); i++) estrellas += '★';

          return crearEl('article', { className: 'review' }, [
            crearEl('div', { className: 'review-head' }, [
              crearEl('span', { className: 'review-author' }, c.autor || ''),
              crearEl('span', { className: 'review-stars' }, estrellas),
            ]),
            crearEl('p', { className: 'review-text' }, c.texto || ''),
          ]);
        });

        cont.replaceChildren.apply(cont, nodosResenas);
      })
      .catch(function () {
        $('#lista-resenas').replaceChildren(
          crearEl('p', { className: 'empty' }, 'No se pudieron cargar las reseñas.')
        );
      });
  }

  function enviarResena(evento) {
    evento.preventDefault();
    var feedback = $('#resena-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Publicando…';

    consultar(OP_CREAR_RESENA, {
      texto: $('#resena-texto').value,
      puntaje: Number($('#resena-calificacion').value),
    })
      .then(function () {
        feedback.className = 'form-feedback is-ok';
        feedback.textContent = '¡Gracias por tu reseña!';
        $('#form-resena').reset();
        cargarResenas();
      })
      .catch(function (err) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No se pudo publicar: ' + (err.message || 'error desconocido');
        if (err.code === 'UNAUTHENTICATED') mostrarSesionResena(null);
      });
  }

  function mostrarSesionResena(usuario) {
    $('#form-sitio-login').hidden = Boolean(usuario);
    $('#form-resena').hidden = !usuario;
    $('#resena-usuario').textContent = usuario ? usuario.usuario : '';
  }

  function cargarSesion() {
    return consultar(OP_SESION_SITIO)
      .then(function (data) {
        mostrarSesionResena(data && data.yo ? data.yo : null);
      })
      .catch(function () {
        mostrarSesionResena(null);
      });
  }

  function iniciarSesionSitio(evento) {
    evento.preventDefault();
    var feedback = $('#sitio-login-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Ingresando…';

    consultar(OP_LOGIN_SITIO, {
      usuario: $('#sitio-login-usuario').value,
      contrasena: $('#sitio-login-password').value,
    })
      .then(function (data) {
        feedback.textContent = '';
        $('#form-sitio-login').reset();
        mostrarSesionResena(data.login);
      })
      .catch(function (err) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = err.message || 'No pudimos iniciar sesión.';
      });
  }

  function cerrarSesionSitio() {
    consultar(OP_LOGOUT_SITIO)
      .catch(function () {})
      .then(function () {
        mostrarSesionResena(null);
      });
  }

  function init() {
    window.__productos = {};

    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) {
          c.classList.remove('is-active');
        });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo') || '';
        cargarProductos();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.variedad = e.target.value;
      cargarProductos();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.q = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarProductos, 250);
    });

    $('#productos-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-agregar');
      if (!btn) return;
      agregarAlCarrito(btn.getAttribute('data-id'));
    });

    $('#carrito').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var i = Number(btn.getAttribute('data-i'));
      var accion = btn.getAttribute('data-acc');
      if (accion === 'mas') cambiarCantidad(i, 1);
      else if (accion === 'menos') cambiarCantidad(i, -1);
      else if (accion === 'quitar') quitarDelCarrito(i);
    });

    $('#form-pedido').addEventListener('submit', enviarPedido);
    $('#form-resena').addEventListener('submit', enviarResena);
    $('#form-sitio-login').addEventListener('submit', iniciarSesionSitio);
    $('#btn-sitio-logout').addEventListener('click', cerrarSesionSitio);

    cargarProductos();
    cargarResenas();
    cargarSesion();
    renderCarrito();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
