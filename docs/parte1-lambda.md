# Parte 1: Lambda con Function URL (tutorial oficial)

Basado en [Tutorial: Create your first AWS CDK app](https://docs.aws.amazon.com/cdk/v2/guide/hello-world.html). Realizado en AWS CloudShell con TypeScript.

## Paso 1: crear el proyecto

```bash
mkdir hello-cdk && cd hello-cdk
cdk init app --language typescript
```

El nombre de la carpeta debe ser exactamente `hello-cdk`, porque CDK lo usa para nombrar las clases (`HelloCdkStack`).

Estructura generada:

```
hello-cdk/
├── bin/hello-cdk.ts        # Punto de entrada: crea la App y el stack
├── lib/hello-cdk-stack.ts  # Aquí se definen los recursos
├── cdk.json                # Le dice al CLI cómo ejecutar la app
├── package.json
└── tsconfig.json
```

## Paso 2: configurar el entorno

En `bin/hello-cdk.ts` se indica la cuenta y región donde se despliega. En este repositorio se usan las variables `CDK_DEFAULT_ACCOUNT` y `CDK_DEFAULT_REGION` para no dejar el ID de la cuenta escrito en el código (ver [`codigo/bin/hello-cdk.ts`](../codigo/bin/hello-cdk.ts)).

## Paso 3: bootstrap

```bash
cdk bootstrap
```

Crea en la cuenta el stack `CDKToolkit`, con un bucket S3 y roles IAM que CDK usa para desplegar. Se hace una sola vez por cuenta y región.

![cdk bootstrap](../img/02-cdk-bootstrap.png)

## Pasos 4 y 5: compilar y listar stacks

```bash
npm run build
cdk list        # HelloCdkStack
```

## Paso 6: definir la función Lambda

En `lib/hello-cdk-stack.ts`:

```typescript
import * as lambda from 'aws-cdk-lib/aws-lambda';

const myFunction = new lambda.Function(this, "HelloWorldFunction", {
  runtime: lambda.Runtime.NODEJS_20_X,
  handler: "index.handler",
  code: lambda.Code.fromInline(`
    exports.handler = async function(event) {
      return {
        statusCode: 200,
        body: JSON.stringify('Hello World!'),
      };
    };
  `),
});
```

Todo construct recibe tres parámetros:

- **scope** (`this`): el stack es el padre del recurso.
- **id** (`"HelloWorldFunction"`): identificador lógico dentro de la app CDK, no el nombre real en AWS.
- **props**: la configuración. `runtime` es la versión de Node.js, `handler` indica archivo `index` y función `handler`, y `code` con `fromInline` lleva el código escrito directamente en el stack.

## Paso 7: definir la Function URL

```typescript
const myFunctionUrl = myFunction.addFunctionUrl({
  authType: lambda.FunctionUrlAuthType.NONE,
});

new cdk.CfnOutput(this, "myFunctionUrlOutput", {
  value: myFunctionUrl.url,
});
```

- `addFunctionUrl` crea un endpoint HTTPS para la Lambda. Con `NONE` queda pública, por eso al final se destruye todo.
- `CfnOutput` imprime la URL al terminar el deploy.

![Código de la parte 1](../img/01-parte1-codigo-lambda.png)

## Paso 8: sintetizar

```bash
cdk synth
```

Genera la plantilla de CloudFormation (en `cdk.out/`). Con pocas líneas se crean 4 recursos: un rol IAM, la función Lambda, la Function URL y el permiso para invocarla.

## Paso 9: desplegar

```bash
cdk deploy
```

Se confirma con `y` y al final aparece la URL en *Outputs*.

## Paso 10: probar

```bash
curl https://<id>.lambda-url.<region>.on.aws/
# "Hello World!"
```

## Paso 11: modificar

Se cambia `'Hello World!'` por `'Hello CDK!'` y se revisa la diferencia antes de desplegar:

```bash
cdk diff
cdk deploy
curl https://<id>.lambda-url.<region>.on.aws/
# "Hello CDK!"
```

`cdk diff` compara la plantilla desplegada con la nueva. `cdk deploy` aplica solo esa diferencia.

Código final de esta parte: [`codigo/parte1-lambda/lib/hello-cdk-stack.ts`](../codigo/parte1-lambda/lib/hello-cdk-stack.ts).

## Paso 12: eliminar

```bash
cdk destroy
```

Se hace al final del ejercicio, después de la parte 2 (ver [parte2-s3.md](parte2-s3.md)).
