// PM2 Ecosystem Config — app.antirisk.uz
module.exports = {
  apps: [
    {
      name: 'antirisk-backend',
      script: './backend/src/server.js',
      cwd: '/var/www/antirisk',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      error_file: '/var/log/pm2/antirisk-backend-error.log',
      out_file: '/var/log/pm2/antirisk-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm Z',
    },
    {
      name: 'antirisk-frontend',
      script: 'node_modules/.bin/next',
      args: 'start',
      cwd: '/var/www/antirisk/frontend',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: '/var/log/pm2/antirisk-frontend-error.log',
      out_file: '/var/log/pm2/antirisk-frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm Z',
    },
  ],
};
