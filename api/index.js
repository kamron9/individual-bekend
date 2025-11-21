// Vercel serverless function entry point
export default async function handler(req, res) {
  // Import app dynamically
  const app = (await import('../server.js')).default;
  
  // Handle the request using Express app
  return app(req, res);
}

