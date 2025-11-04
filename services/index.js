require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const listenMock = require('../mock-server');
const circuitBreaker = require('../circuitBreaker');

fastify.get('/getUsers', async (request, reply) => {
    const resp = await fetch(`${process.env.EVENT_API_URL}/getUsers`);
    const data = await resp.json();
    reply.send(data); 
});

fastify.post('/addEvent', async (request, reply) => {
  try {
    const data = await circuitBreaker.execute(async () => {
      const resp = await fetch(`${process.env.EVENT_API_URL}/addEvent`, {
        method: 'POST',
        body: JSON.stringify({
          id: new Date().getTime(),
          ...request.body,
        }),
      });
      if (!resp.ok) {
        throw new Error('Service unavailable');
      }
      return resp.json();
    });
    reply.send(data);
  } catch (err) {
    reply.status(500).send({ error: err.message });
  }
});

fastify.get('/getEvents', async (request, reply) => {  
    const resp = await fetch(`${process.env.EVENT_API_URL}/getEvents`);
    const data = await resp.json();
    reply.send(data);
});

fastify.get('/getEventsByUserId/:id', async (request, reply) => {
    const { id } = request.params;
    const user = await fetch(`${process.env.EVENT_API_URL}/getUserById/${id}`);
    const userData = await user.json();
    const userEvents = userData.events;

    const eventPromises = userEvents.map(eventId =>
        fetch(`${process.env.EVENT_API_URL}/getEventById/${eventId}`)
    );

    const eventResponses = await Promise.all(eventPromises);
    const eventDataPromises = eventResponses.map(resp => resp.json());
    const eventArray = await Promise.all(eventDataPromises);

    reply.send(eventArray);
});

fastify.listen({ port: 3000 }, (err) => {
    listenMock();
    if (err) {
      fastify.log.error(err);
      process.exit();
    }
});