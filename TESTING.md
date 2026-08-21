# ADEMOLA Testing Strategy

## Unit Tests
Run the test suite locally using `pytest`:
```bash
uv run pytest -v
```

## Coverage
To generate a coverage report:
```bash
uv run coverage run -m pytest
uv run coverage report -m
```
Target coverage for ADEMOLA core components is >80%.

## Security Scanning
ADEMOLA uses `bandit` to scan for common security vulnerabilities (e.g., hardcoded passwords, unsafe shell execution).
```bash
uv run bandit -r agents api core memory providers security skills tools
```

## E2E Smoke Tests
Before deploying or committing to the main branch, verify the system can boot and the core components initialize properly:

1. **Syntax Check**: Ensure all Python files compile.
   ```bash
   python -m compileall -q agents api core memory providers security skills tools
   ```
2. **Secret Scan**: Ensure no `.env` files or API keys are committed.
   ```bash
   git grep -n -I -E '(sk-[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{20,}|BEGIN (RSA|EC|OPENSSH) PRIVATE KEY)' -- . ':!.git'
   ```
3. **Boot Test**: Run the API server and ensure it binds to port 8000 without crashing.
   ```bash
   uvicorn api.main:app --host 127.0.0.1 --port 8000 &
   sleep 3
   curl http://127.0.0.1:8000/health
   kill %1
   ```

## Live Provider Tests
Because ADEMOLA relies on external LLM providers (OpenAI, Anthropic, Gemini, OpenRouter), testing the full orchestrator requires live API keys. Ensure these keys are loaded into `.env` when running integration tests, but **never** hardcode them into the test files.
