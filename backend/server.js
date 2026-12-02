const app = require("./app");
const config = require("./app/config");
const ensureIndexes = require("./app/utils/indexes.util");
const MongoDB = require("./app/utils/mongodb.util");

// Kết nối cơ sở dữ liệu và khởi tạo chỉ mục trước khi mở cổng HTTP.
async function startServer() {
  try {
    await MongoDB.connect(config.db.uri);
    await ensureIndexes(MongoDB.client);
    console.log("Connected to the database.");

    const PORT = config.app.port;
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Cannot connect to the database.", error);
    process.exit(1);
  }
}

startServer();
