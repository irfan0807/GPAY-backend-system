// MongoDB Replica Set Initialization Script
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongodb-primary:27017", priority: 2 },
    { _id: 1, host: "mongodb-secondary1:27017", priority: 1 },
    { _id: 2, host: "mongodb-secondary2:27017", priority: 1 }
  ]
});

// Wait for replica set to be ready
while (rs.status().ok !== 1) {
  sleep(1000);
}

// Create initial database and collections
use payment_system;

// Create collections with validation
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "phone", "firstName", "lastName", "password"],
      properties: {
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
        },
        phone: {
          bsonType: "string",
          minLength: 10
        },
        firstName: {
          bsonType: "string",
          minLength: 1
        },
        lastName: {
          bsonType: "string",
          minLength: 1
        }
      }
    }
  }
});

db.createCollection("wallets", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId", "balance", "currency"],
      properties: {
        balance: {
          bsonType: "number",
          minimum: 0
        },
        currency: {
          bsonType: "string",
          pattern: "^[A-Z]{3}$"
        }
      }
    }
  }
});

db.createCollection("transactions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["transactionId", "userId", "type", "amount", "currency"],
      properties: {
        amount: {
          bsonType: "number",
          minimum: 0
        },
        type: {
          bsonType: "string",
          enum: ["payment", "transfer", "refund", "deposit", "withdrawal"]
        },
        status: {
          bsonType: "string",
          enum: ["pending", "processing", "completed", "failed", "cancelled"]
        }
      }
    }
  }
});

// Create indexes for performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "phone": 1 }, { unique: true });
db.users.createIndex({ "createdAt": -1 });

db.wallets.createIndex({ "userId": 1 }, { unique: true });
db.wallets.createIndex({ "status": 1 });

db.transactions.createIndex({ "transactionId": 1 }, { unique: true });
db.transactions.createIndex({ "userId": 1, "createdAt": -1 });
db.transactions.createIndex({ "status": 1, "createdAt": -1 });
db.transactions.createIndex({ "type": 1, "status": 1 });

print("MongoDB replica set and initial setup completed successfully!");