/* =============================================================================
   Cafetería Origen — único módulo cliente GraphQL (y subida binaria auxiliar)
   Ningún otro archivo del frontend invoca fetch().
   ============================================================================= */
(function (global) {
  'use strict';

  var ENDPOINT_GRAPHQL = '/graphql';
  var csrfCache = null;

  /**
   * Ejecuta una operación GraphQL con nombre contra POST /graphql.
   * Revisa siempre el arreglo `errors` aunque el código HTTP sea 200.
   */
  function consultar(operacion, variables) {
    if (typeof operacion !== 'string' || !operacion.trim()) {
      return Promise.reject(new Error('La operación GraphQL es obligatoria.'));
    }

    return fetch(ENDPOINT_GRAPHQL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'apollo-require-preflight': 'true',
      },
      body: JSON.stringify({
        query: operacion,
        variables: variables || {},
      }),
    }).then(function (res) {
      return res
        .json()
        .catch(function () {
          return { data: null, errors: [{ message: 'Respuesta inválida del servidor.' }] };
        })
        .then(function (cuerpo) {
          if (cuerpo && Array.isArray(cuerpo.errors) && cuerpo.errors.length > 0) {
            var primero = cuerpo.errors[0] || {};
            var err = new Error(primero.message || 'Error en la operación GraphQL.');
            err.code = (primero.extensions && primero.extensions.code) || 'GRAPHQL_ERROR';
            err.errors = cuerpo.errors;
            throw err;
          }
          if (!res.ok) {
            var errHttp = new Error('Error de comunicación con el servidor (' + res.status + ').');
            errHttp.code = 'HTTP_' + res.status;
            throw errHttp;
          }
          return cuerpo ? cuerpo.data : null;
        });
    });
  }

  function obtenerTokenCsrf(forzar) {
    if (csrfCache && !forzar) {
      return Promise.resolve(csrfCache);
    }
    return fetch('/api/csrf-token', { credentials: 'same-origin' })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        csrfCache = (data && (data.csrfToken || data.token)) || null;
        return csrfCache;
      });
  }

  /**
   * Subida de imágenes del panel: única operación que permanece en REST
   * (POST /api/admin/imagenes) por seguridad, reutilizando este único cliente HTTP.
   */
  function subirImagenRest(nombre, contenidoBase64, reintento) {
    return obtenerTokenCsrf(false).then(function (token) {
      var headers = { 'Content-Type': 'application/json' };
      if (token) headers['X-CSRF-Token'] = token;

      return fetch('/api/admin/imagenes', {
        method: 'POST',
        credentials: 'same-origin',
        headers: headers,
        body: JSON.stringify({ nombre: nombre, contenidoBase64: contenidoBase64 }),
      }).then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (res.status === 403 && !reintento) {
              csrfCache = null;
              return obtenerTokenCsrf(true).then(function () {
                return subirImagenRest(nombre, contenidoBase64, true);
              });
            }
            if (!res.ok) {
              throw new Error((data && data.error) || 'No se pudo subir la imagen.');
            }
            return data;
          });
      });
    });
  }

  var cliente = {
    consultar: consultar,
    subirImagenRest: subirImagenRest,
  };

  global.OrigenGraphQL = cliente;
  global.consultar = consultar;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = cliente;
  }
})(typeof window !== 'undefined' ? window : globalThis);
