import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elb from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as sst from "@serverless-stack/resources";
import * as iam from 'aws-cdk-lib/aws-iam';
import { SubnetType } from 'aws-cdk-lib/aws-ec2';
import { use } from "@serverless-stack/resources";
import aws from 'aws-sdk';
import { DependencyStack } from './DependencyStack';
import * as ecs_patterns from "aws-cdk-lib/aws-ecs-patterns";
import { Duration } from 'aws-cdk-lib';
import { PushMigrationDockerImageToEcr } from './pushDockerImage';

aws.config.update({
    region: "us-east-1"
});

export class FargateLaunch extends sst.Stack {
    constructor(scope: any, id: string, props?: any) {
        super(scope, id, props);

        const { vpc } =
            use(DependencyStack);

        const { repositoryUri } = use(PushMigrationDockerImageToEcr)

        const executionRolePolicy = new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            resources: ['*'],
            actions: [
                "sts:AssumeRole",
                "secretsmanager:GetSecretValue",
                "ecr:GetAuthorizationToken",
                "ecr:BatchCheckLayerAvailability",
                "ecr:GetDownloadUrlForLayer",
                "ecr:BatchGetImage",
                "logs:CreateLogStream",
                "logs:PutLogEvents",
                "s3:GetObject"
            ],
        });

        // Cluster creaetion ----------
        const cluster = new ecs.Cluster(this, 'Cluster', {
            vpc,
            clusterName: `${process.env.STAGE}-${process.env.APP_NAME}`
        });

        const securityGroup = new ec2.SecurityGroup(this, `${process.env.STAGE}-affinity-appsync-security-group`, {
            vpc: vpc,
            allowAllOutbound: true,
            description: 'CDK Security Group'
        });

        // securityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(22), 'SSH frm anywhere');
        securityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(process.env.PORT), 'SSH frm anywhere');


        // Creating task defination ---------
        const taskDefinition = new ecs.FargateTaskDefinition(this, 'TaskDef', {
            memoryLimitMiB: 2048,
            cpu: 1024
        });
        taskDefinition.addToExecutionRolePolicy(executionRolePolicy)
        taskDefinition.addToTaskRolePolicy(executionRolePolicy)
        const specificContainer = taskDefinition.addContainer('testContatiner', {
            // The Public reposity url will Hard coded
            image: ecs.ContainerImage.fromRegistry(`${repositoryUri}:latest`),
            memoryLimitMiB: 2048,
            cpu: 1024,
            // store the logs in cloudwatch 
            logging: ecs.LogDriver.awsLogs({ 
              streamPrefix: `${process.env.STAGE}-${process.env.APP_NAME}-logs`
            }),
        });
        specificContainer.addPortMappings({
            containerPort: process.env.PORT
        });

        // Creating ECS service ------------------
        const ecsService = new ecs.FargateService(this, 'Service', {
            cluster,
            taskDefinition,
            desiredCount: 1,
            assignPublicIp: false,
            serviceName: `${process.env.STAGE}-${process.env.APP_NAME}-Service`,
            securityGroups: [securityGroup]
        });

        const scaling = ecsService.autoScaleTaskCount({ maxCapacity: 6, minCapacity: 2 });
        scaling.scaleOnCpuUtilization('CpuScaling', {
            targetUtilizationPercent: 50,
            scaleInCooldown: Duration.seconds(60),
            scaleOutCooldown: Duration.seconds(60)
        });

        const lb = new elb.ApplicationLoadBalancer(this, 'LB', {
            vpc,
            internetFacing: true
        });

        const listener = lb.addListener('PublicListener', { port: process.env.PORT, open: true });
        listener.addTargets('ECS', {
            port: process.env.PORT,
            targets: [
                ecsService
            ],
            healthCheck: {
                path: '/v1/build_number'
            }
        })
        listener.connections.allowDefaultPortFromAnyIpv4('Open to the world');
    }
}
