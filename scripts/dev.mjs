import { spawn } from 'node:child_process';

const commands = [
  ['server', 'npm', ['--prefix', 'server', 'run', 'dev']],
  ['web', 'npm', ['--prefix', 'web', 'run', 'dev']]
];

const children = commands.map(([name, command, args]) => {
  const child = spawn(command, args, { stdio: 'inherit' });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${name} exited with code ${code}`);
      process.exitCode = code;
    }
  });
  return child;
});

const stop = () => {
  for (const child of children) {
    child.kill('SIGTERM');
  }
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
