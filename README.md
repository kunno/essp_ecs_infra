# essp_ecs_infra

This repository consists of Serverless Stack (SST) source code for Affinity's infrastructure, which includes:

1) **Networking**: Virtual Private Cloud (VPC), Availability Zones (AZs), Subnets, and NAT Gateways



### Deploying into different AWS Accounts in your AWS Organization

In ~/.aws/credentials

```bash
[affinity-dev]                                                <--- CREDENTIALS FROM THE DEV ACCOUNT
aws_access_key_id = AKIA....
aws_secret_access_key = ....
region = us-east-1

[affinity-staging]
role_arn = arn:aws:iam::{ACCOUNT_NUMBER}:role/{ROLE_NAME}     <--- ACCOUNT NUMBER AND ROLE FOR THE STAGING ACCOUNT
source_profile = affinity-dev
```

#### Environment Variables

Stage (demo/dev/staging/prod) specific settings should be maintained in environment files as
described [here](https://docs.serverless-stack.com/environment-variables).

#### Basic Commands

### `npm install`
Start by installing all dependencies

### `npx sst update`
Update SST and matching CDK versions

### `npx sst console`
Launch the SST Console

### `npx sst start --stage=[dev/staging/prod]`
Start the Live Lambda Development environment

### `npx sst build --stage=[dev/staging/prod]`
Build your SST app and synthesize your stacks
Generates a `.build/` directory with the compiled files and a `.build/cdk.out/` directory with the synthesized
CloudFormation stacks.

### `npx sst test --stage=[dev/staging/prod]`
Runs your tests using Jest. Takes all the [Jest CLI options](https://jestjs.io/docs/en/cli).

### `npx sst deploy --stage=[dev/staging/prod]`
Deploy all your SST stack apps to AWS. Or optionally deploy a specific stack.

### `npx sst remove --stage=[dev/staging/prod]`
Remove all your SST stack apps and all the resources. Or optionally remove a specific stack.


#### Deploy into Dev

To deploy into the dev environment, run

```shell
$ AWS_PROFILE=affinity-dev npx sst deploy --stage=dev
```

This will use the environment variables found in these files in this priority order: `.env.dev.local`, `.env.dev`
, `.env.local`, `.env`

#### Deploy into Staging

To deploy into the staging environment, run

```shell
$ AWS_PROFILE=affinity-staging npx sst deploy --stage=staging
```

This will use the environment variables found in these files in this priority order: `.env.staging.local`
, `.env.staging`, `.env.local`, `.env`


## Getting Started with Serverless Stack (SST)

This project was bootstrapped
with [Create Serverless Stack](https://docs.serverless-stack.com/packages/create-serverless-stack).


## Documentation

Learn more about the Serverless Stack.

- [Docs](https://docs.serverless-stack.com)
- [@serverless-stack/cli](https://docs.serverless-stack.com/packages/cli)
- [@serverless-stack/resources](https://docs.serverless-stack.com/packages/resources)

