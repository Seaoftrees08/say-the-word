// Test Vertex AI authentication
const { GoogleAuth } = require('google-auth-library');

async function testAuth() {
  try {
    // Check if GOOGLE_APPLICATION_CREDENTIALS is set
    console.log('GOOGLE_APPLICATION_CREDENTIALS:', process.env.GOOGLE_APPLICATION_CREDENTIALS);
    console.log('GOOGLE_CLOUD_PROJECT:', process.env.GOOGLE_CLOUD_PROJECT);
    
    const auth = new GoogleAuth({
      scopes: 'https://www.googleapis.com/auth/cloud-platform',
    });
    
    const client = await auth.getClient();
    const projectId = await auth.getProjectId();
    
    console.log('Auth client type:', client.constructor.name);
    console.log('Project ID from auth:', projectId);
    
    // Get credentials info
    const credentials = await auth.getCredentials();
    console.log('Client email:', credentials.client_email || 'N/A (not service account)');
    
  } catch (error) {
    console.error('Auth error:', error.message);
  }
}

testAuth();
