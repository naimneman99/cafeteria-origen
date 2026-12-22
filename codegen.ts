import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'src/graphql/schema.graphql',
  generates: {
    'src/graphql/generated/types.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useIndexSignature: false,
        contextType: '../contexto#GraphQLContext',
        mappers: {
          Producto: '../modelos#ProductoModel',
          Mesa: '../modelos#MesaModel',
          ItemPedido: '../modelos#ItemPedidoModel',
          Pedido: '../modelos#PedidoModel',
          Resena: '../modelos#ResenaModel',
          Usuario: '../modelos#UsuarioModel',
        },
      },
    },
  },
};

export default config;
