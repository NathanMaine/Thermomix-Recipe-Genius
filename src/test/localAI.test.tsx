import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { AI_PROVIDERS, generateOrConvertRecipe } from '../../services/aiService';
import { loginUser, registerUser } from '../../services/authService';

const recipe = {
  title: 'Soup',
  description: 'd',
  servings: '2',
  totalTime: '10 min',
  ingredients: [{ amount: '200 g', name: 'Leek' }],
  steps: [{ instruction: 'Chop' }],
};

const reply = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });

describe('local AI', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('needs no API key and calls only the local endpoint', async () => {
    fetchMock.mockResolvedValue(reply(JSON.stringify(recipe)));

    await expect(generateOrConvertRecipe('leek soup', 'generate', 'local', '')).resolves.toEqual(recipe);

    expect(AI_PROVIDERS.local.requiresApiKey).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/llm/chat/completions');
    expect(init.headers.Authorization).toBeUndefined();
    const body = JSON.parse(init.body);
    expect(body.model).toBe('llama3.1:8b');
    expect(body.response_format.type).toBe('json_schema');
  });

  it('rejects a reply that is not a recipe', async () => {
    fetchMock.mockResolvedValue(reply('{"title": "Soup"}'));
    await expect(generateOrConvertRecipe('x', 'generate', 'local', '')).rejects.toThrow(/Invalid recipe/);
  });

  it('explains an unreachable server', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(generateOrConvertRecipe('x', 'generate', 'local', '')).rejects.toThrow(
      /Cannot reach the model server at \/llm.*LLM_BASE_URL/
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('passes on the server message and names the model variable on 404', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "model 'x' not found" } }), { status: 404 })
    );
    await expect(generateOrConvertRecipe('x', 'generate', 'local', '')).rejects.toThrow(
      /model 'x' not found.*LLM_MODEL/
    );
  });

  it('lets a new account register without a key and generate', async () => {
    registerUser('cook', 'pw', '', 'local');
    loginUser('cook', 'pw');
    render(<App />);

    expect(screen.getByRole('button', { name: /Create Recipe with Local AI/ })).not.toBeDisabled();
    expect(screen.queryByText(/No API key set/)).toBeNull();
  });

  it('offers local first on the sign-up form, with no key field', () => {
    render(<App />);
    fireEvent.click(screen.getByText('Get Started'));
    fireEvent.click(screen.getByText("Don't have an account? Sign up"));

    expect(screen.queryByLabelText(/API Key/)).toBeNull();
    fireEvent.click(screen.getByText('Google Gemini'));
    expect(screen.getByLabelText(/API Key/)).toBeInTheDocument();
  });
});
