const app = require('./app');
const { AppDataSource } = require('./data-source');

const PORT = process.env.PORT || 3000;

AppDataSource.initialize()
  .then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to the database', err);
    process.exit(1);
  });