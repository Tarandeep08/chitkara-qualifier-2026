const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY');

// Helper Functions
function generateFibonacci(n) {
  if (n <= 0) return [];
  if (n === 1) return [0];
  
  const fib = [0, 1];
  for (let i = 2; i < n; i++) {
    fib.push(fib[i - 1] + fib[i - 2]);
  }
  return fib;
}

function isPrime(num) {
  if (num < 2) return false;
  if (num === 2) return true;
  if (num % 2 === 0) return false;
  
  for (let i = 3; i <= Math.sqrt(num); i += 2) {
    if (num % i === 0) return false;
  }
  return true;
}

function filterPrimes(arr) {
  return arr.filter(num => isPrime(num));
}

function calculateGCD(a, b) {
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return a;
}

function calculateHCF(arr) {
  if (arr.length === 0) return null;
  return arr.reduce((acc, num) => calculateGCD(acc, num));
}

function calculateLCM(arr) {
  if (arr.length === 0) return null;
  
  const gcd = (a, b) => calculateGCD(a, b);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  
  return arr.reduce((acc, num) => lcm(acc, num));
}

async function getAIResponse(question) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const prompt = `Answer the following question with just ONE WORD or a very short phrase (maximum 2-3 words). No explanations, no sentences, just the direct answer.\n\nQuestion: ${question}\n\nAnswer:`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();
    
    // Extract first word or short phrase
    const answer = text.split(/[\n.]/).filter(s => s.trim())[0].trim();
    return answer;
  } catch (error) {
    console.error('AI Error:', error);
    throw new Error('AI service unavailable');
  }
}

// GET /health endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: "your.email@chitkara.edu.in"
  });
});

// POST /bfhl endpoint
app.post('/bfhl', async (req, res) => {
  try {
    const keys = Object.keys(req.body);
    
    // Validate: exactly one key
    if (keys.length === 0) {
      return res.status(400).json({
        is_success: false,
        error: "Request body is empty"
      });
    }
    
    if (keys.length > 1) {
      return res.status(400).json({
        is_success: false,
        error: "Request must contain exactly one key"
      });
    }
    
    const key = keys[0];
    const value = req.body[key];
    
    let data;
    
    switch (key) {
      case 'fibonacci':
        if (typeof value !== 'number' || value < 0 || !Number.isInteger(value)) {
          return res.status(400).json({
            is_success: false,
            error: "Fibonacci input must be a non-negative integer"
          });
        }
        data = generateFibonacci(value);
        break;
        
      case 'prime':
        if (!Array.isArray(value) || value.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: "Prime input must be a non-empty array of integers"
          });
        }
        if (!value.every(num => typeof num === 'number' && Number.isInteger(num))) {
          return res.status(400).json({
            is_success: false,
            error: "All elements in prime array must be integers"
          });
        }
        data = filterPrimes(value);
        break;
        
      case 'lcm':
        if (!Array.isArray(value) || value.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: "LCM input must be a non-empty array of integers"
          });
        }
        if (!value.every(num => typeof num === 'number' && Number.isInteger(num) && num > 0)) {
          return res.status(400).json({
            is_success: false,
            error: "All elements in LCM array must be positive integers"
          });
        }
        data = calculateLCM(value);
        break;
        
      case 'hcf':
        if (!Array.isArray(value) || value.length === 0) {
          return res.status(400).json({
            is_success: false,
            error: "HCF input must be a non-empty array of integers"
          });
        }
        if (!value.every(num => typeof num === 'number' && Number.isInteger(num) && num > 0)) {
          return res.status(400).json({
            is_success: false,
            error: "All elements in HCF array must be positive integers"
          });
        }
        data = calculateHCF(value);
        break;
        
      case 'AI':
        if (typeof value !== 'string' || value.trim().length === 0) {
          return res.status(400).json({
            is_success: false,
            error: "AI input must be a non-empty string"
          });
        }
        data = await getAIResponse(value);
        break;
        
      default:
        return res.status(400).json({
          is_success: false,
          error: `Invalid key '${key}'. Must be one of: fibonacci, prime, lcm, hcf, AI`
        });
    }
    
    res.status(200).json({
      is_success: true,
      official_email: "your.email@chitkara.edu.in",
      data: data
    });
    
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      is_success: false,
      error: error.message || "Internal server error"
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    is_success: false,
    error: "Endpoint not found"
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    is_success: false,
    error: "Internal server error"
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
