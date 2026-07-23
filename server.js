require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = require("./src/app");
const connectToDb = require("./src/config/db.config")


const port = process.env.PORT || 8080;



app.listen(port, () => {
    connectToDb();
    console.log(`Server is running on port : ${port}....`);
});

