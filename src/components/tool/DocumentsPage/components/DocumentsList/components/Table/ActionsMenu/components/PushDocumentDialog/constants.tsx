// Demo has no real multi-environment deployment — pretend we're running in "prod" so every
// lower-environment push option is available to showcase the feature.
const DEMO_APP_ENV: string = 'prod';

export type EnvOption = {
  label: string;
  value: string;
  description: string;
  color: string;
};

export type Step = 'env' | 'version';

export const ENV_OPTIONS: EnvOption[] = [
  { label: 'Development', value: 'dev', description: 'Push to the dev environment', color: '#4CAF50' },
  { label: 'QA', value: 'qa', description: 'Push to the QA environment', color: '#2196F3' },
  { label: 'Acceptance', value: 'accp', description: 'Push to the Acceptance environment', color: '#FF9800' },
];

export const getAvailableEnvOptions = (): EnvOption[] => {
  const currentEnv = DEMO_APP_ENV;
  if (currentEnv === 'qa') return ENV_OPTIONS.filter((env) => env.value === 'dev');
  if (currentEnv === 'accp') return ENV_OPTIONS.filter((env) => env.value === 'dev' || env.value === 'qa');
  if (currentEnv === 'prod') return ENV_OPTIONS.filter((env) => env.value === 'dev' || env.value === 'qa' || env.value === 'accp');
  return ENV_OPTIONS;
};
