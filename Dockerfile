FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Install uv for fast dependency resolution
RUN pip install uv

# Copy project files
COPY pyproject.toml README.md ./
COPY agents/ agents/
COPY api/ api/
COPY core/ core/
COPY frontend/ frontend/
COPY memory/ memory/
COPY providers/ providers/
COPY security/ security/
COPY skills/ skills/
COPY tools/ tools/

# Install the application
RUN uv pip install --system -e .

# Create workspace and db directories
RUN mkdir -p workspace && chmod 777 workspace

# Expose API port
EXPOSE 8000

# Run the API server
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
