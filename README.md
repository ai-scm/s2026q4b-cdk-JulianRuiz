# Assignment CDK – Semillero

Ejercicio práctico de **AWS CDK v2 con TypeScript**, realizado en **AWS CloudShell** (región `us-east-1`):

1. **Parte 1:** seguir el tutorial oficial [Create your first AWS CDK app](https://docs.aws.amazon.com/cdk/v2/guide/hello-world.html), que crea una función **Lambda** con una **Function URL**.
2. **Parte 2:** modificar el CDK para que cree un **bucket S3** y suba automáticamente un archivo de texto con el contenido **"hola mundo"**.

> En este documento los datos de la cuenta se reemplazan por marcadores: `<cuenta>` (ID de la cuenta), `<id>` (identificador de la URL de la Lambda) y `<bucket>` (nombre generado del bucket).

## Contenido del repositorio

| Ruta | Qué contiene |
| --- | --- |
| [`docs/parte1-lambda.md`](docs/parte1-lambda.md) | Explicación detallada del tutorial (Lambda + Function URL) |
| [`docs/parte2-s3.md`](docs/parte2-s3.md) | Explicación línea por línea del bucket S3 con `hola.txt` |
| [`docs/problemas-y-soluciones.md`](docs/problemas-y-soluciones.md) | Errores encontrados y cómo se resolvieron |
| [`codigo/parte1-lambda/lib/hello-cdk-stack.ts`](codigo/parte1-lambda/lib/hello-cdk-stack.ts) | Código del stack al terminar la parte 1 |
| [`codigo/parte2-s3/lib/hello-cdk-stack.ts`](codigo/parte2-s3/lib/hello-cdk-stack.ts) | Código del stack al terminar la parte 2 (versión final) |
| [`codigo/bin/hello-cdk.ts`](codigo/bin/hello-cdk.ts) | Punto de entrada de la app, sin el ID de la cuenta |

## Arquitectura final

```
HelloCdkStack (CloudFormation)
├── Lambda HelloWorldFunction (Node.js 20) ── Function URL pública ──> "Hello CDK!"
└── Bucket S3 HolaMundoBucket (privado)
    └── hola.txt  ──> "hola mundo"   (subido por BucketDeployment)
```

---

## Paso a paso

### Paso 0: preparar el CDK CLI

El CDK CLI que trae CloudShell (2.1142.0) es más viejo que la librería que instala `cdk init`, y da el error `Cloud assembly schema version mismatch`. Se instaló el CLI dentro del proyecto y se creó un alias (detalle en [problemas y soluciones](docs/problemas-y-soluciones.md)):

```bash
npm install --save-dev aws-cdk@latest
alias cdk='npx cdk'
cdk --version
```

**Resultado esperado:**

```
2.1149.0 (build ...)     # o una versión superior
```

---

## Parte 1: Lambda con Function URL

### Paso 1: crear el proyecto

```bash
mkdir hello-cdk && cd hello-cdk
cdk init app --language typescript
```

**Resultado esperado:** se crea la estructura del proyecto y termina con `✅ All done!`.

```
hello-cdk/
├── bin/hello-cdk.ts        # Punto de entrada: crea la App y el stack
├── lib/hello-cdk-stack.ts  # Aquí se definen los recursos
├── cdk.json
├── package.json
└── tsconfig.json
```

### Paso 2: configurar el entorno

En `bin/hello-cdk.ts` se define en qué cuenta y región se despliega. Para no dejar el ID de la cuenta en el repositorio, se usan variables de entorno ([ver archivo](codigo/bin/hello-cdk.ts)):

```typescript
env: {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION,
},
```

### Paso 3: bootstrap

```bash
cdk bootstrap
```

Crea en la cuenta el stack `CDKToolkit`, con los recursos que CDK necesita para desplegar. Se hace una sola vez por cuenta y región.

**Resultado esperado:**

```
 ⏳  Bootstrapping environment aws://<cuenta>/us-east-1...
 ✅  Environment aws://<cuenta>/us-east-1 bootstrapped.
```

Si ya estaba hecho, termina con `bootstrapped (no changes)`.

### Pasos 4 y 5: compilar y listar los stacks

```bash
npm run build
cdk list
```

**Resultado esperado:** `npm run build` termina sin errores y `cdk list` muestra:

```
HelloCdkStack
```

### Paso 6: definir la función Lambda

En `lib/hello-cdk-stack.ts` se importa el módulo de Lambda y se crea la función con el construct `lambda.Function`, que recibe `scope` (`this`), `id` (`"HelloWorldFunction"`) y `props` (`runtime`, `handler` y `code`):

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

### Paso 7: definir la Function URL

Se agrega una URL pública (sin autenticación) para invocar la Lambda, y una salida de CloudFormation para mostrarla al desplegar:

```typescript
const myFunctionUrl = myFunction.addFunctionUrl({
  authType: lambda.FunctionUrlAuthType.NONE,
});

new cdk.CfnOutput(this, "myFunctionUrlOutput", {
  value: myFunctionUrl.url,
});
```

### Paso 8: sintetizar la plantilla de CloudFormation

```bash
cdk synth
```

**Resultado esperado:** imprime una plantilla en YAML (y la guarda en JSON en `cdk.out/`) con 4 recursos principales:

```
Resources:
  HelloWorldFunctionServiceRole...       Type: AWS::IAM::Role
  HelloWorldFunction...                  Type: AWS::Lambda::Function
  HelloWorldFunctionFunctionUrl...       Type: AWS::Lambda::Url
  HelloWorldFunctioninvokefunctionurl... Type: AWS::Lambda::Permission
Outputs:
  myFunctionUrlOutput: ...
```

### Paso 9: desplegar

```bash
cdk deploy
```

Muestra los cambios de IAM y pregunta `Do you wish to deploy these changes (y/n)?`. Se responde `y`.

**Resultado esperado:**

```
 ✅  HelloCdkStack

Outputs:
HelloCdkStack.myFunctionUrlOutput = https://<id>.lambda-url.us-east-1.on.aws/
```

### Paso 10: probar la Lambda

```bash
curl https://<id>.lambda-url.us-east-1.on.aws/
```

**Resultado esperado:**

```
"Hello World!"
```

### Paso 11: modificar la Lambda

Se cambia `'Hello World!'` por `'Hello CDK!'` en `lib/hello-cdk-stack.ts` y se revisa la diferencia antes de desplegar:

```bash
cdk diff
```

**Resultado esperado:** solo cambia el código de la función.

```
Resources
[~] AWS::Lambda::Function HelloWorldFunction ...
 └─ [~] Code
     └─ [~] .ZipFile:
         ├─ [-] ... JSON.stringify('Hello World!') ...
         └─ [+] ... JSON.stringify('Hello CDK!') ...
```

```bash
cdk deploy
curl https://<id>.lambda-url.us-east-1.on.aws/
```

**Resultado esperado:** la URL es la misma de antes (CloudFormation solo actualiza la función) y ahora responde:

```
"Hello CDK!"
```

Código al terminar la parte 1: [`codigo/parte1-lambda/lib/hello-cdk-stack.ts`](codigo/parte1-lambda/lib/hello-cdk-stack.ts).

---

## Parte 2: bucket S3 con "hola mundo"

### Paso 12: agregar el bucket y el archivo

En el mismo stack se importan los módulos de S3 y se agregan tres constructs ([código completo](codigo/parte2-s3/lib/hello-cdk-stack.ts), [explicación línea por línea](docs/parte2-s3.md)):

```typescript
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';

// Bucket privado que se borra con cdk destroy
const myBucket = new s3.Bucket(this, "HolaMundoBucket", {
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  removalPolicy: cdk.RemovalPolicy.DESTROY,
  autoDeleteObjects: true,
});

// Sube hola.txt con el contenido "hola mundo"
new s3deploy.BucketDeployment(this, "DeployHolaMundo", {
  destinationBucket: myBucket,
  sources: [s3deploy.Source.data("hola.txt", "hola mundo")],
});

// Muestra el nombre del bucket al desplegar
new cdk.CfnOutput(this, "bucketNameOutput", {
  value: myBucket.bucketName,
});
```

### Paso 13: revisar los cambios

```bash
npm run build
cdk diff
```

**Resultado esperado:** aparecen como nuevos (`[+]`) el bucket (`AWS::S3::Bucket`), su política, el `BucketDeployment` (`Custom::CDKBucketDeployment`) y las Lambdas auxiliares con sus roles IAM. CDK las agrega para copiar el archivo y para vaciar el bucket al destruirlo.

### Paso 14: desplegar

```bash
cdk deploy
```

**Resultado esperado:**

```
 ✅  HelloCdkStack

Outputs:
HelloCdkStack.bucketNameOutput = hellocdkstack-holamundobucket<sufijo>
HelloCdkStack.myFunctionUrlOutput = https://<id>.lambda-url.us-east-1.on.aws/
```

### Paso 15: verificar el archivo en S3

```bash
aws s3 ls s3://<bucket>/
aws s3 cp s3://<bucket>/hola.txt - ; echo
```

**Resultado esperado:**

```
2026-11-30 15:45:26         10 hola.txt
hola mundo
```

En la consola, **S3 → bucket `hellocdkstack-holamundobucket...`** muestra el objeto `hola.txt`: tipo `txt`, tamaño `10.0 B`, clase de almacenamiento `Estándar`.

Código final: [`codigo/parte2-s3/lib/hello-cdk-stack.ts`](codigo/parte2-s3/lib/hello-cdk-stack.ts).

---

## Paso 16: eliminar todo

Después de presentar el ejercicio:

```bash
cdk destroy
```

**Resultado esperado:**

```
Are you sure you want to delete: HelloCdkStack (y/n)? y
HelloCdkStack: destroying... [1/1]

 ✅  HelloCdkStack: destroyed
```

Gracias a `removalPolicy: DESTROY` y `autoDeleteObjects: true` se borran la Lambda, la URL, el bucket y el archivo. Después de esto, la URL de la Lambda deja de responder.

---

## Resumen de comandos

| Comando | Para qué sirve |
| --- | --- |
| `cdk init app --language typescript` | Crea la estructura del proyecto |
| `cdk bootstrap` | Prepara la cuenta/región para desplegar con CDK |
| `npm run build` | Compila TypeScript y detecta errores |
| `cdk list` | Lista los stacks de la app |
| `cdk synth` | Genera la plantilla de CloudFormation |
| `cdk diff` | Compara lo desplegado con los cambios locales |
| `cdk deploy` | Despliega el stack en AWS |
| `cdk destroy` | Elimina el stack y sus recursos |

## Conceptos clave

- **Infraestructura como código:** los recursos de AWS se definen en TypeScript y CDK los convierte en una plantilla de CloudFormation.
- **Construct:** cada recurso (`lambda.Function`, `s3.Bucket`, etc.) es un construct que recibe `scope`, `id` y `props`.
- **Estado deseado:** el código describe cómo debe quedar la infraestructura; `cdk deploy` aplica solo las diferencias mediante un *change set*.
- **Constructs L2:** con pocas líneas, CDK crea también los roles IAM, permisos y recursos auxiliares necesarios.

## Costo

Prácticamente $0: la Lambda solo cobra por invocación (dentro de la capa gratuita), el archivo pesa 10 bytes y las Lambdas auxiliares solo se ejecutan durante el deploy y el destroy.
