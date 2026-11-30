# Problemas encontrados y soluciones

## 1. `Cloud assembly schema version mismatch`

Al ejecutar `cdk bootstrap` o `cdk synth` en CloudShell:

```
This CDK CLI is not compatible with the CDK library used by your application.
(Cloud assembly schema version mismatch: Maximum schema version supported is 54.x.x,
but found 55.0.0. You need at least CLI version 2.1149.0 to read this manifest.)
```

**Causa:** el CDK CLI que trae CloudShell (2.1142.0) es más viejo que la librería `aws-cdk-lib` que instala `cdk init`.

**Solución:** no se puede actualizar el CLI global sin `sudo` (`EACCES`), y en CloudShell lo instalado fuera de `$HOME` se pierde al reiniciar la sesión. Se instaló el CLI dentro del proyecto y se creó un alias:

```bash
npm install --save-dev aws-cdk@latest
alias cdk='npx cdk'
cdk --version   # 2.1149.0 o superior
```

Ventaja adicional: la versión del CLI queda fijada en `package.json`, así que quien clone el proyecto usa la misma.

El alias se pierde al abrir otra terminal: hay que volver a ejecutarlo (o usar `npx cdk ...` directamente).

## 2. Aviso `NodeVersionSupportWarning`

```
The AWS SDK for JavaScript (v3) versions published after the first week of January 2027
will require node >=22. You are running node v20.20.2.
```

Es solo un aviso y no impide el bootstrap ni el deploy. A futuro conviene usar Node.js 22 o superior (por ejemplo con `nvm install 22`).

## 3. Datos sensibles en el repositorio

El tutorial pone el ID de la cuenta directamente en `bin/hello-cdk.ts`. Para no publicarlo, en este repositorio se reemplazó por variables de entorno:

```typescript
env: {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION,
},
```

Tampoco se incluyen en la documentación el ID de la cuenta, ARN, URLs reales de la Lambda ni nombres reales de recursos: donde hacen falta se usan marcadores como `<id>`, `<region>` o `<bucket>`.
