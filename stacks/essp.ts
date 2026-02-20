import { DependencyStack } from "./DependencyStack";
import { App } from "@serverless-stack/resources";
import { PushMigrationDockerImageToEcr } from './pushDockerImage'
import { FargateLaunch } from './fargate'

export default async function (app: App) {
    app.setDefaultFunctionProps({
        runtime: "nodejs16.x",
        srcPath: "services"
    });
    await app.stack(DependencyStack)
    .stack(PushMigrationDockerImageToEcr)
    new FargateLaunch(app, 'fargateService');
}
