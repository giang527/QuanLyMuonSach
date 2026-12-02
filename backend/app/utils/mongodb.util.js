const { MongoClient } = require("mongodb");

class MongoDB {
  // Tái sử dụng MongoClient đã kết nối trong cùng tiến trình.
  static connect = async (uri) => {
    if (this.client) return this.client;
    this.client = await MongoClient.connect(uri);
    return this.client;
  };
}

module.exports = MongoDB;
