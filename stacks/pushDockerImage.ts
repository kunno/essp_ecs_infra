import * as sst from "@serverless-stack/resources";
import { execSync } from 'child_process'
import aws from 'aws-sdk';
import {
    SecretsManagerClient,
    GetSecretValueCommand,
} from '@aws-sdk/client-secrets-manager';
import { CfnPublicRepository } from "aws-cdk-lib/aws-ecr";
import * as AWS from "@aws-sdk/client-ecr-public";
import { StackContext } from "@serverless-stack/resources";
const client = new AWS.ECRPUBLIC({ region: "us-east-1" });

const ecs = new aws.ECS()
const ecr = new aws.ECR()

export async function PushMigrationDockerImageToEcr({ stack, app }: StackContext) {

    let repositoryUri: string

    await client.describeRepositories({ repositoryNames: ['db-migration'] })
        .then((data) => {
            if (data?.repositories?.length) {
                repositoryUri = data?.repositories[0]?.repositoryUri!
            }
        }).catch(async (e) => {
            // This will create public repositry
            const repository = await client.createRepository({ repositoryName: 'db-migration' })
            repositoryUri = repository?.repository?.repositoryUri!
        })

    await pushImage(repositoryUri!)
    return { repositoryUri: repositoryUri! }
}


async function pushImage(uri: string) {

    const uriWithoutName = uri?.split('/db-migration')[0]

    let credentials: any
    const SecretId = `${process.env.STAGE}/aws/creadentials`;
    console.log(`Retrieving  aws credentials from ${SecretId}`);
    const secretsManager = new SecretsManagerClient({});
    const secret = await secretsManager.send(
        new GetSecretValueCommand({ SecretId })
    );

    if (!secret.SecretString) {
        throw new Error("Aws settings not found.")
    }
    credentials = JSON.parse(secret.SecretString);

    // Commands to push image to docker will taken from aws public repositry view push commands        
    execSync(`aws ecr-public get-login-password --region us-east-1 | docker login --username AWS --password-stdin ${uriWithoutName}`);
    execSync(`docker build -t db-migration --build-arg GIT_USER=${credentials?.GIT_USER} --build-arg STAGE=${process.env.STAGE} --build-arg GIT_PASSWORD=${credentials?.GIT_PASSWORD} --network=host .`);
    execSync(`docker tag db-migration:latest ${uri}:latest`);
    execSync(`docker push ${uri}:latest`);

    // /**
    //  * Force deploy if cluster already exist----------
    //  */
    let clusterList: any
    ecs.listClusters(async function (err, data) {
        if (err) console.log(err, err.stack); // an error occurred
        else {
            data?.clusterArns?.map(element => {
                const cluster = element.split('/')
                clusterList = cluster.filter(element => element == 'Db-Migration-Cluster')
                if (clusterList?.length) {
                    execSync(`aws ecs update-service --cluster Db-Migration-Cluster --service Db-Migration-Service --force-new-deployment --region us-east-1`);
                }
            })
        }
    });
}
