const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = process.env.PORT || 5000;

// middleware
app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.7lusiir.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const createEventCollection = client.db("socailEvents").collection("events");
    const joinedEventsCollection = client.db("socailEvents").collection("joinEvents");

    app.post("/events", async (req, res) => {
      const eventData = req.body;
      const result = await createEventCollection.insertOne(eventData);
      res.send(result);
    });

    app.get("/events", async (req, res) => {
      try {
        const events = await createEventCollection
          .find({})
          .sort({ eventDate: 1 })
          .toArray();

        res.send(events);
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Error fetching events" });
      }
    });

    app.get('/events/:id', async (req, res) => {
      const id = req.params.id;
      try {
        const event = await createEventCollection.findOne({ _id: new ObjectId(id) });
        if (!event) return res.status(404).send("Event not found");
        res.send(event);
      } catch (error) {
        res.status(500).send("Server error");
      }
    });

    // join event

    app.post('/join-event', async (req, res) => {
      const { eventId, userEmail, userName } = req.body;
      const query = {
        userEmail: userEmail,
        eventId: eventId,
      };

      try {
        const alreadyJoined = await joinedEventsCollection.findOne(query);
        if (alreadyJoined) {
          return res.status(400).send({ message: "You have already joined this event." });
        }

        const joinedEvent = {
          eventId: new ObjectId(eventId),
          userEmail,
          userName,
          joinedAt: new Date()
        };

        const result = await joinedEventsCollection.insertOne(joinedEvent);
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Server Error", error });
      }
    });



    // GET /joined-events?userEmail=user@example.com
    app.get('/joined-events', async (req, res) => {
      const userEmail = req.query.userEmail;

      try {
        const query = { userEmail };
        const joinedEvents = await joinedEventsCollection.find(query).toArray();
        res.send(joinedEvents);
      } catch (error) {
        console.error("Error fetching joined events:", error);
        res.status(500).send({ message: "Server Error", error });
      }
    });



    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get("/", (req, res) => {
  res.send("Social Events Server is running");
});

app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});
