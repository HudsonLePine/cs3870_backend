import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

// Create Express app
const app = express();
// Middleware
app.use(cors());
app.use(express.json()); // replaces body-parser

// Server configuration
const PORT = process.env.PORT ?? 8081;
const HOST = process.env.HOST ?? "0.0.0.0";

// Start server
app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});

// MongoDB
const url = process.env.MONGO_URI;
const dbname = process.env.DBNAME;
const collection = process.env.COLLECTION;

const client = new MongoClient(url);
const db = client.db(dbname);

app.get("/name", (req, res) => {
  res.send("Hello World!");
});

app.get("/contacts", async (req, res) => {
  await client.connect();
  console.log("Node connected successfully to GET MongoDB");
  const query = {};
  const results = await db
    .collection(collection)
    .find(query)
    .limit(100)
    .toArray();
  console.log(results);
  res.status(200).json(results);
  res.send(results);
});

app.get("/contacts/:name", async (req, res) => {
  const contactName = req.params.name;
  console.log("Contact to find :", contactName);
  await client.connect();
  console.log("Node connected successfully to GET-id MongoDB");
  const query = { contact_name: contactName };
  const results = await db.collection(collection).findOne(query);
  console.log("Results :", results);
  if (!results) {
    res.status(404);
    res.send("Not Found");
  } else {
    res.status(200);
    res.json(results);
  }
});

app.post("/contacts", async (req, res) => {
  try {
    // The body exists
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(400)
        .send({ message: "Bad request: No data provided." });
    }

    // Extract fields from body
    const { contact_name, phone_number, message, image_url } = req.body;

    // Connect to MongoDB
    await client.connect();
    console.log("Node connected successfully to POST MongoDB");

    // Reference collection
    const contactsCollection = db.collection(collection);

    // Check if contact already exists
    const existingContact = await contactsCollection.findOne({
      contact_name: contact_name,
    });
    if (existingContact) {
      return res.status(409).json({
        message: `Contact with name '${contact_name}' already exists.`,
      });
    }

    // Create new Document to POST
    const newDocument = {
      contact_name,
      phone_number,
      message,
      image_url,
    };
    console.log(newDocument);

    // Insert new document into MongoDB
    const result = await contactsCollection.insertOne(newDocument);
    console.log("Document inserted:", result);

    // Acknowledge frontend
    res.status(201);
    res.json({ message: "New contact added successfully" });
  } catch (error) {
    console.error("Error in POST /contacts:", error);
    res.status(500);
    res.json({ message: "Failed to add contact: " + error.message });
  } finally {
    await client.close();
  }
});

app.delete("/contacts/:name", async (req, res) => {
  try {
    // Read parameter id
    const name = req.params.name;
    console.log("Contact to delete :", name);
    // Connect to MongoDB
    await client.connect();
    console.log("Node connected successfully to POST MongoDB");
    // Reference collection
    const contactsCollection = db.collection(collection);
    // Check if contact already exists
    const existingContact = await contactsCollection.findOne({
      contact_name: name,
    });
    if (!existingContact) {
      return res.status(404).json({
        message: `Contact with name ${name} does NOT exist.`,
      });
    }
    // Define query
    const query = { contact_name: name };
    // Delete one contact
    const results = await db.collection("contacts").deleteOne(query);
    // Response to Client
    res.status(200);
    // res.send(results);
    res.send({ message: `Contact ${name} was DELETED successfully.` });
  } catch (error) {
    console.error("Error deleting robot:", error);
    res.status(500).send({ message: "Internal Server Error" + error });
  }
});

app.put("/contacts/:name", async (req, res) => {
  try {
    const name = req.params.name;
    console.log("Contact to update:", name);

    // Validate body
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(400)
        .json({ message: "Bad request: No update data provided." });
    }

    const { contact_name, phone_number, message, image_url } = req.body;

    // Connect to MongoDB
    await client.connect();
    console.log("Node connected successfully to PUT MongoDB");

    const contactsCollection = db.collection(collection);

    // Check if contact exists
    const existingContact = await contactsCollection.findOne({
      contact_name: name,
    });

    if (!existingContact) {
      return res.status(404).json({
        message: `Contact with name '${name}' does NOT exist.`,
      });
    }

    // Build update object dynamically
    const updateFields = {};
    if (contact_name) updateFields.contact_name = contact_name;
    if (phone_number) updateFields.phone_number = phone_number;
    if (message) updateFields.message = message;
    if (image_url) updateFields.image_url = image_url;

    // Execute the update
    const result = await contactsCollection.updateOne(
      { contact_name: name },
      { $set: updateFields }
    );

    console.log("Update result:", result);

    res.status(200).json({
      message: `Contact '${name}' updated successfully.`,
      updated_fields: updateFields,
    });

  } catch (error) {
    console.error("Error in PUT /contacts:", error);
    res.status(500).json({
      message: "Failed to update contact: " + error.message,
    });
  } finally {
    await client.close();
  }
});



