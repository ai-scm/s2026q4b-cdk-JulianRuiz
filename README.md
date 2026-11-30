# Assignment CDK – Semillero

Ejercicio práctico de **AWS CDK v2 con TypeScript**:

1. Seguir el tutorial oficial [Create your first AWS CDK app](https://docs.aws.amazon.com/cdk/v2/guide/hello-world.html), que crea una función **Lambda** con una **Function URL**.
2. Modificar el CDK para que cree un **bucket S3** y suba automáticamente un archivo de texto con el contenido **"hola mundo"**.

## Contenido del repositorio

| Ruta | Qué contiene |
| --- | --- |
| [`docs/parte1-lambda.md`](docs/parte1-lambda.md) | Guía paso a paso del tutorial: Lambda + Function URL |
| [`docs/parte2-s3.md`](docs/parte2-s3.md) | Guía paso a paso del bucket S3 con `hola.txt`, con explicación línea por línea |
| [`docs/problemas-y-soluciones.md`](docs/problemas-y-soluciones.md) | Errores encontrados durante el ejercicio y cómo se resolvieron |
| [`codigo/parte1-lambda/lib/hello-cdk-stack.ts`](codigo/parte1-lambda/lib/hello-cdk-stack.ts) | Código del stack al terminar la parte 1 |
| [`codigo/parte2-s3/lib/hello-cdk-stack.ts`](codigo/parte2-s3/lib/hello-cdk-stack.ts) | Código del stack al terminar la parte 2 (versión final) |
| [`codigo/bin/hello-cdk.ts`](codigo/bin/hello-cdk.ts) | Punto de entrada de la app CDK, sin datos de la cuenta |
| [`img/`](img/) | Pantallazos del proceso (con datos sensibles ocultos) |

## Arquitectura final

```
HelloCdkStack (CloudFormation)
├── Lambda HelloWorldFunction (Node.js 20) ── Function URL pública ──> "Hello CDK!"
└── Bucket S3 HolaMundoBucket (privado)
    └── hola.txt  ──> "hola mundo"   (subido por BucketDeployment)
```

## Requisitos

- Cuenta de AWS con permisos para CloudFormation, Lambda, S3 e IAM.
- AWS CloudShell (o AWS CLI configurado), Node.js y npm.
- AWS CDK CLI **2.1149.0 o superior** (ver [problemas y soluciones](docs/problemas-y-soluciones.md)).

## Cómo reproducirlo

```bash
# 1. Crear el proyecto (el nombre de la carpeta debe ser exactamente hello-cdk)
mkdir hello-cdk && cd hello-cdk
npx aws-cdk@latest init app --language typescript

# 2. Instalar el CLI de CDK en el proyecto y usarlo con un alias
npm install --save-dev aws-cdk@latest
alias cdk='npx cdk'

# 3. Copiar el código de este repositorio
#    codigo/bin/hello-cdk.ts                  -> bin/hello-cdk.ts
#    codigo/parte2-s3/lib/hello-cdk-stack.ts  -> lib/hello-cdk-stack.ts

# 4. Preparar la cuenta (solo la primera vez por cuenta/región)
cdk bootstrap

# 5. Compilar, revisar y desplegar
npm run build
cdk synth
cdk deploy

# 6. Probar
curl <URL de myFunctionUrlOutput>                # "Hello CDK!"
aws s3 cp s3://<bucket de bucketNameOutput>/hola.txt -   # hola mundo

# 7. Eliminar todo
cdk destroy
```

## Comandos de CDK usados

| Comando | Para qué sirve |
| --- | --- |
| `cdk init app --language typescript` | Crea la estructura del proyecto |
| `cdk bootstrap` | Prepara la cuenta/región con los recursos que CDK necesita para desplegar |
| `npm run build` | Compila TypeScript y detecta errores |
| `cdk list` | Lista los stacks de la app |
| `cdk synth` | Genera la plantilla de CloudFormation |
| `cdk diff` | Compara lo desplegado con los cambios locales |
| `cdk deploy` | Despliega el stack en AWS |
| `cdk destroy` | Elimina el stack y sus recursos |

## Conceptos clave

- **Infraestructura como código:** los recursos de AWS se definen en TypeScript y CDK los convierte en una plantilla de CloudFormation.
- **Construct:** cada recurso (`lambda.Function`, `s3.Bucket`, etc.) es un construct que recibe `scope`, `id` y `props`.
- **Estado deseado:** el código describe cómo debe quedar la infraestructura. `cdk deploy` aplica solo las diferencias mediante un *change set*.
- **Constructs L2:** con pocas líneas, CDK crea también los roles IAM, permisos y recursos auxiliares necesarios.
