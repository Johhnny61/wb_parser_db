const db = new pg.Client({
    user: process.env.PGUSER,
    host: process.env.PGHOST,
    database: process.env.PGDATABASE,
    password: process.env.PGPASSWORD,
    port: process.env.PGPORT,
  });
  
  db.connect((err) => err 
      ? console.log('Error while connecting to db: ', err) 
      : console.log('Connected to DB:', process.env.PGDATABASE)
  );