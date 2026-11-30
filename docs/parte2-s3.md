# Parte 2: bucket S3 con el archivo "hola mundo"

Objetivo: modificar el CDK para que cree un bucket S3 y ponga dentro, de forma automática, un archivo de texto con el contenido "hola mundo". Se hace en el mismo stack de la parte 1.

Código completo: [`codigo/parte2-s3/lib/hello-cdk-stack.ts`](../codigo/parte2-s3/lib/hello-cdk-stack.ts).

## Módulos usados

- **`aws-s3`**: construct `Bucket`, que crea el bucket.
- **`aws-s3-deployment`**: construct `BucketDeployment`, que copia archivos al bucket durante el deploy. CloudFormation por sí solo no sube archivos a S3, así que CDK crea una Lambda auxiliar (*custom resource*) que hace la copia.

Los dos vienen dentro de `aws-cdk-lib`, no hay que instalar nada adicional.

## Explicación del código nuevo

### Imports

```typescript
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
```

### Bucket

```typescript
const myBucket = new s3.Bucket(this, "HolaMundoBucket", {
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  removalPolicy: cdk.RemovalPolicy.DESTROY,
  autoDeleteObjects: true,
});
```

| Línea | Qué hace |
| --- | --- |
| `new s3.Bucket(this, "HolaMundoBucket", {...})` | Crea el bucket. No se le da nombre: CDK genera uno único, porque los nombres de bucket son únicos en todo AWS. |
| `blockPublicAccess: BLOCK_ALL` | Bloquea todo acceso público. Solo usuarios con permisos en la cuenta pueden leerlo. |
| `removalPolicy: DESTROY` | Por defecto CDK conserva los buckets al hacer `cdk destroy`. Con esto se borra junto con el stack. |
| `autoDeleteObjects: true` | AWS no deja borrar un bucket con archivos. Esto lo vacía antes de borrarlo. |

### Archivo "hola mundo"

```typescript
new s3deploy.BucketDeployment(this, "DeployHolaMundo", {
  destinationBucket: myBucket,
  sources: [s3deploy.Source.data("hola.txt", "hola mundo")],
});
```

| Línea | Qué hace |
| --- | --- |
| `new s3deploy.BucketDeployment(...)` | Recurso que copia archivos al bucket en cada deploy. |
| `destinationBucket: myBucket` | Bucket de destino. CDK sabe que debe crear primero el bucket y asigna los permisos automáticamente. |
| `Source.data("hola.txt", "hola mundo")` | Crea un archivo a partir de texto: nombre `hola.txt`, contenido `hola mundo`. `sources` es una lista, así que se podrían subir varios archivos o una carpeta con `Source.asset('./carpeta')`. |

### Salida

```typescript
new cdk.CfnOutput(this, "bucketNameOutput", {
  value: myBucket.bucketName,
});
```

Imprime el nombre que CDK le generó al bucket al terminar el deploy.

## Despliegue

```bash
npm run build
cdk diff      # muestra el bucket, el BucketDeployment, las Lambdas auxiliares y sus roles
cdk deploy
```

En *Outputs* aparecen `bucketNameOutput` y `myFunctionUrlOutput`.

## Verificación

```bash
BUCKET=$(aws cloudformation describe-stacks --stack-name HelloCdkStack \
  --query "Stacks[0].Outputs[?OutputKey=='bucketNameOutput'].OutputValue" --output text)

aws s3 ls s3://$BUCKET/            # lista hola.txt
aws s3 cp s3://$BUCKET/hola.txt -  # imprime: hola mundo
```

También se puede ver en la consola: **S3 → bucket `hellocdkstack-holamundobucket...` → `hola.txt` → Abrir**.

## Limpieza

```bash
cdk destroy
```

Gracias a `removalPolicy: DESTROY` y `autoDeleteObjects: true` se borran la Lambda, la URL, el bucket y el archivo.

## Costo

Prácticamente $0: todo cabe en la capa gratuita. El archivo pesa 10 bytes y las Lambdas auxiliares solo se ejecutan durante el deploy y el destroy. Lo único que queda después del `cdk destroy` son los assets que CDK subió al bucket de bootstrap (`cdk-hnb659fds-assets-...`), que cuestan fracciones de centavo al mes.
