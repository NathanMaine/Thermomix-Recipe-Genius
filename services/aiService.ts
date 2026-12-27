/**
 * Multi-provider AI service for recipe generation.
 * Uses a local model server by default; Gemini and Grok are used only when selected.
 */

import { GoogleGenAI, Type } from "@google/genai";
import { createXai } from '@ai-sdk/xai';
import { generateText } from 'ai';
import { ThermomixRecipe, AIProvider, AIProviderConfig } from '../types';

// By default the dev server forwards /llm to LLM_BASE_URL (see vite.config.ts),
// so the browser needs no CORS setup. VITE_LLM_BASE_URL makes the browser call a
// server directly, for a static build.
const LOCAL_BASE_URL = (process.env.VITE_LLM_BASE_URL || '/llm').replace(/\/+$/, '');
const LOCAL_MODEL = process.env.LLM_MODEL || 'llama3.1:8b';
const LOCAL_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * Configuration for supported AI providers.
 */
export const AI_PROVIDERS: Record<AIProvider, AIProviderConfig> = {
  local: {
    name: 'Local AI',
    description: 'A model server on your own machine or network',
    apiKeyUrl: '',
    model: LOCAL_MODEL,
    requiresApiKey: false,
  },
  gemini: {
    name: 'Google Gemini',
    description: 'Google\'s advanced AI model for recipe generation',
    apiKeyUrl: 'https://ai.google.dev/',
    model: 'gemini-1.5-pro',
    requiresApiKey: true,
  },
  grok: {
    name: 'Grok (xAI)',
    description: 'xAI\'s helpful and maximally truthful AI',
    apiKeyUrl: 'https://console.x.ai/',
    model: 'grok-2-1212',
    requiresApiKey: true,
  },
};

/**
 * Schema definition for structured recipe output.
 * Ensures consistent JSON structure for all generated recipes.
 */
const recipeSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "The title of the recipe." },
    description: { type: Type.STRING, description: "A brief, enticing description of the dish." },
    servings: { type: Type.STRING, description: "The number of servings, e.g., '4 people'." },
    totalTime: { type: Type.STRING, description: "The estimated total time to prepare the dish, e.g., '45 minutes'." },
    ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          amount: { type: Type.STRING, description: "The quantity and unit, e.g., '100 g' or '1 tsp'." },
          name: { type: Type.STRING, description: "The name of the ingredient, e.g., 'Onion, quartered'." },
        },
        required: ["amount", "name"],
      },
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: { type: Type.STRING, description: "The specific action to perform." },
          duration: { type: Type.STRING, nullable: true, description: "Time for the operation, e.g., '3 sec' or '10 min'." },
          speed: { type: Type.STRING, nullable: true, description: "Thermomix speed setting, e.g., 'Speed 5', 'Spoon speed', or 'Kneading function'." },
          temperature: { type: Type.STRING, nullable: true, description: "Temperature setting, e.g., '100°C' or 'Varoma'." },
        },
        required: ["instruction"],
      },
    },
  },
  required: ["title", "description", "servings", "totalTime", "ingredients", "steps"],
};

/** The same shape as recipeSchema, as JSON Schema for OpenAI-compatible servers. */
const recipeJsonSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    servings: { type: 'string' },
    totalTime: { type: 'string' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: { amount: { type: 'string' }, name: { type: 'string' } },
        required: ['amount', 'name'],
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          instruction: { type: 'string' },
          duration: { type: 'string' },
          speed: { type: 'string' },
          temperature: { type: 'string' },
        },
        required: ['instruction'],
      },
    },
  },
  required: ['title', 'description', 'servings', 'totalTime', 'ingredients', 'steps'],
};

/**
 * Generates a new Thermomix recipe or converts an existing recipe using the specified AI provider.
 *
 * @param prompt - The user's input (recipe description for generation, or recipe text/URL for conversion)
 * @param mode - Whether to 'generate' a new recipe or 'convert' an existing one
 * @param provider - The AI provider to use ('local', 'gemini' or 'grok')
 * @param apiKey - The user's API key for a cloud provider; ignored for 'local'
 * @returns Promise resolving to a structured ThermomixRecipe object
 * @throws Error if API call fails or response parsing fails
 */
export const generateOrConvertRecipe = async (
  prompt: string,
  mode: 'generate' | 'convert',
  provider: AIProvider,
  apiKey: string
): Promise<ThermomixRecipe> => {
  // Validate API key
  if (AI_PROVIDERS[provider].requiresApiKey && !apiKey) {
    const providerConfig = AI_PROVIDERS[provider];
    throw new Error(`API key is required for ${providerConfig.name}. Please set your API key in settings.`);
  }

  // System instruction to guide the AI's behavior - WEIGHT-BASED FOCUS
  const systemInstruction = `You are an expert chef specializing in creating and adapting recipes for the Thermomix TM6 with a focus on PRECISE WEIGHT-BASED MEASUREMENTS. The Thermomix has a built-in digital scale, so ALL ingredients must be measured by WEIGHT (grams/ounces) rather than volume measurements.

CRITICAL REQUIREMENTS:
- Use GRAMS (g) as the primary unit for ALL ingredients (e.g., "200 g flour", "50 g butter", "1 kg chicken")
- Avoid volume measurements like cups, tablespoons, teaspoons whenever possible
- Only use volume measurements for liquids when weight measurement isn't practical (e.g., "250 ml milk")
- Emphasize the Thermomix's weighing capabilities in instructions
- Place ingredients directly on the scale in the mixing bowl when appropriate
- Your output must be a valid JSON object with exactly these fields: title (string), description (string), servings (string), totalTime (string), ingredients (array of objects with amount and name), and steps (array of objects with instruction, and optional duration, speed, temperature).

IMPORTANT: Return ONLY the JSON object, without any markdown formatting, code blocks, or additional text. The JSON must include all required fields: title and steps array.`;

  // Create the appropriate user prompt based on the mode - WEIGHT FOCUS
  const userPrompt =
    mode === 'generate'
      ? `Generate a Thermomix TM6 recipe using PRECISE WEIGHT MEASUREMENTS for: "${prompt}". Use grams as the primary measurement unit for all solid ingredients. Only use volume measurements for liquids when absolutely necessary. Emphasize the built-in scale functionality.`
      : `Convert this recipe to a Thermomix TM6 version using PRECISE WEIGHT MEASUREMENTS: "${prompt}". Convert all volume measurements (cups, tablespoons, etc.) to grams where possible. Use the Thermomix scale for accurate measurements. If it's a URL, analyze the recipe content first.`;

  try {
    if (provider === 'local') {
      return await callLocalAPI(userPrompt, systemInstruction);
    } else if (provider === 'gemini') {
      return await callGeminiAPI(apiKey, userPrompt, systemInstruction);
    } else if (provider === 'grok') {
      return await callGrokAPI(apiKey, userPrompt, systemInstruction);
    } else {
      throw new Error(`Unsupported AI provider: ${provider}`);
    }
  } catch (error) {
    console.error(`Error calling ${provider} API:`, error);
    if (error instanceof Error) {
      throw new Error(`Failed to generate recipe: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the recipe.");
  }
};

/**
 * Call an OpenAI-compatible server on the local network.
 * A failure here is reported, never retried against a cloud provider.
 */
const callLocalAPI = async (
  userPrompt: string,
  systemInstruction: string
): Promise<ThermomixRecipe> => {
  let response: Response;
  try {
    response = await fetch(`${LOCAL_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(LOCAL_TIMEOUT_MS),
      body: JSON.stringify({
        model: LOCAL_MODEL,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 4096,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'recipe', schema: recipeJsonSchema },
        },
      }),
    });
  } catch {
    throw new Error(
      `Cannot reach the model server at ${LOCAL_BASE_URL}. Check that it is running and that LLM_BASE_URL (or VITE_LLM_BASE_URL) is correct.`
    );
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.error?.message ?? body?.error ?? '';
    const hint =
      response.status === 404
        ? ` Check that the server has the model "${LOCAL_MODEL}" (LLM_MODEL).`
        : '';
    throw new Error(`The model server returned ${response.status}. ${detail}${hint}`);
  }

  const data = await response.json();
  const content: string = data?.choices?.[0]?.message?.content ?? '';
  const recipeData = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1) || 'null');

  if (!recipeData?.title || !Array.isArray(recipeData.ingredients) || !Array.isArray(recipeData.steps) || recipeData.steps.length === 0) {
    throw new Error(`Invalid recipe format received from model "${LOCAL_MODEL}". Try again or use a larger model.`);
  }

  return recipeData as ThermomixRecipe;
};

/**
 * Call Google Gemini API
 */
const callGeminiAPI = async (
  apiKey: string,
  userPrompt: string,
  systemInstruction: string
): Promise<ThermomixRecipe> => {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: AI_PROVIDERS.gemini.model,
    contents: userPrompt,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: recipeSchema,
    },
  });

  const jsonText = response.text.trim();
  const recipeData = JSON.parse(jsonText);

  // Basic validation
  if (!recipeData.title || !Array.isArray(recipeData.steps)) {
    throw new Error("Invalid recipe format received from Gemini API.");
  }

  return recipeData as ThermomixRecipe;
};

/**
 * Call Grok API
 */
const callGrokAPI = async (
  apiKey: string,
  userPrompt: string,
  systemInstruction: string
): Promise<ThermomixRecipe> => {
  const grok = createXai({
    apiKey: apiKey,
  });

  const response = await generateText({
    model: grok(AI_PROVIDERS.grok.model),
    system: systemInstruction,
    prompt: userPrompt,
  });

  let jsonText = response.text.trim();

  // Extract JSON from markdown code blocks if present
  const jsonMatch = jsonText.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (jsonMatch) {
    jsonText = jsonMatch[1];
  }

  // Also handle cases where JSON might be preceded by explanatory text
  const jsonStartIndex = jsonText.indexOf('{');
  const jsonEndIndex = jsonText.lastIndexOf('}');
  if (jsonStartIndex !== -1 && jsonEndIndex !== -1 && jsonEndIndex > jsonStartIndex) {
    jsonText = jsonText.substring(jsonStartIndex, jsonEndIndex + 1);
  }

  console.log('Grok raw response:', response.text);
  console.log('Extracted JSON:', jsonText);

  const recipeData = JSON.parse(jsonText);

  console.log('Parsed recipe data:', recipeData);

  // More robust validation with better error messages
  const validationErrors = [];
  if (!recipeData.title || typeof recipeData.title !== 'string') {
    validationErrors.push('Missing or invalid title field');
  }
  if (!recipeData.steps || !Array.isArray(recipeData.steps)) {
    validationErrors.push('Missing or invalid steps array');
  } else if (recipeData.steps.length === 0) {
    validationErrors.push('Steps array is empty');
  }

  if (validationErrors.length > 0) {
    console.error('Validation errors:', validationErrors);
    console.error('Full recipe data:', JSON.stringify(recipeData, null, 2));
    throw new Error(`Invalid recipe format received from Grok API: ${validationErrors.join(', ')}`);
  }

  return recipeData as ThermomixRecipe;
};

/**
 * Test API key functionality for a provider.
 * Makes a simple API call to verify the key works.
 *
 * @param provider - The AI provider to test
 * @param apiKey - The API key to test
 * @returns Promise resolving to true if the API key works
 * @throws Error if the API key is invalid or the call fails
 */
export const testApiKey = async (
  provider: AIProvider,
  apiKey: string
): Promise<boolean> => {
  if (!apiKey) {
    throw new Error('API key is required');
  }

  try {
    if (provider === 'gemini') {
      return await testGeminiApiKey(apiKey);
    } else if (provider === 'grok') {
      return await testGrokApiKey(apiKey);
    } else {
      throw new Error(`Unsupported AI provider: ${provider}`);
    }
  } catch (error) {
    console.error(`Error testing ${provider} API key:`, error);
    if (error instanceof Error) {
      throw new Error(`API key test failed: ${error.message}`);
    }
    throw new Error('API key test failed: Unknown error');
  }
};

/**
 * Test Gemini API key with a simple call
 */
const testGeminiApiKey = async (apiKey: string): Promise<boolean> => {
  const ai = new GoogleGenAI({ apiKey });

  // Simple test prompt
  const testPrompt = "Say 'Hello, API key is working!' in exactly those words.";

  const response = await ai.models.generateContent({
    model: AI_PROVIDERS.gemini.model,
    contents: testPrompt,
    config: {
      maxOutputTokens: 50,
    },
  });

  const responseText = response.text.trim().toLowerCase();
  if (responseText.includes('hello') && responseText.includes('api key') && responseText.includes('working')) {
    return true;
  } else {
    throw new Error('Unexpected response from Gemini API');
  }
};

/**
 * Test Grok API key with a simple call
 */
const testGrokApiKey = async (apiKey: string): Promise<boolean> => {
  const grok = createXai({
    apiKey: apiKey,
  });

  // Simple test prompt
  const testPrompt = "Say 'Hello, API key is working!' in exactly those words.";

  const response = await generateText({
    model: grok(AI_PROVIDERS.grok.model),
    system: "You are a helpful assistant. Respond exactly as requested.",
    prompt: testPrompt,
  });

  const responseText = response.text.trim().toLowerCase();
  if (responseText.includes('hello') && responseText.includes('api key') && responseText.includes('working')) {
    return true;
  } else {
    throw new Error('Unexpected response from Grok API');
  }
};