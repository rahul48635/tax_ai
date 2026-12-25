declare module "swagger-ui-dist/swagger-ui-es-bundle.js" {
  const SwaggerUI: (options: { url: string; domNode: HTMLElement } & Record<string, unknown>) => unknown;
  export default SwaggerUI;
}
