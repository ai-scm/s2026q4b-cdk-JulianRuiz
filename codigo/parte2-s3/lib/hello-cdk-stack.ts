import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
// Import the Lambda module
import * as lambda from 'aws-cdk-lib/aws-lambda';
// Import S3 and S3 Deployment modules
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';

export class HelloCdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ===== Parte 1: Lambda del tutorial =====

    // Define la función Lambda
    const myFunction = new lambda.Function(this, "HelloWorldFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(`
        exports.handler = async function(event) {
          return {
            statusCode: 200,
            body: JSON.stringify('Hello CDK!'),
          };
        };
      `),
    });

    // Define la URL pública de la función
    const myFunctionUrl = myFunction.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.NONE,
    });

    // Salida de CloudFormation con la URL
    new cdk.CfnOutput(this, "myFunctionUrlOutput", {
      value: myFunctionUrl.url,
    });

    // ===== Parte 2: bucket S3 con el archivo "hola mundo" =====

    // Crea un bucket S3 privado
    const myBucket = new s3.Bucket(this, "HolaMundoBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // cdk destroy borra el bucket
      autoDeleteObjects: true,                  // y vacía su contenido antes
    });

    // Sube automáticamente un archivo hola.txt con el texto "hola mundo"
    new s3deploy.BucketDeployment(this, "DeployHolaMundo", {
      destinationBucket: myBucket,
      sources: [s3deploy.Source.data("hola.txt", "hola mundo")],
    });

    // Salida de CloudFormation con el nombre del bucket
    new cdk.CfnOutput(this, "bucketNameOutput", {
      value: myBucket.bucketName,
    });
  }
}
