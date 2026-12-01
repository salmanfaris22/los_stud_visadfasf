# LMS developer commands. Run `make help`.
SHELL := /bin/bash
export PATH := /opt/homebrew/opt/postgresql@16/bin:$(PATH)

help: ## Show commands
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk -F':.*?## ' '{printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

services: ## Start Postgres, MinIO, Mailpit (Homebrew services)
	brew services start postgresql@16; brew services start minio; brew services start mailpit

db: ## Create the lms and lms_test databases (first time)
	psql -d postgres -tc "SELECT 1 FROM pg_roles WHERE rolname='lms'" | grep -q 1 || psql -d postgres -c "CREATE ROLE lms LOGIN PASSWORD 'lms' CREATEDB"
	psql -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='lms'" | grep -q 1 || createdb -O lms lms
	psql -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='lms_test'" | grep -q 1 || createdb -O lms lms_test

install: ## Install Node packages and Go modules
	cd frontend && pnpm install
	cd backend && go mod download

migrate: ## Apply database migrations
	cd backend && go run ./cmd/migrate up

seed: ## Roles, super admin, batch types, website content + demo data
	cd backend && go run ./cmd/seed -demo

sqlc: ## Regenerate the repository layer from SQL
	cd backend && sqlc generate

api: ## Run the Go API on :8080
	cd backend && go run ./cmd/api

gen: ## Regenerate the protos from internal/dto + backend/tools/rpcgen/spec.txt, then all code and docs/API.md
	cd backend && go run ./tools/protogen && go run ./tools/rpcgen
	$(MAKE) proto
	python3 scripts/gen-api-docs.py

proto: ## Regenerate Go + TypeScript code from proto/ (buf)
	PATH="$(CURDIR)/frontend/node_modules/.bin:$$PATH" buf generate

run: ## Run the apps (student :3000, admin :3001) and the Go API (:8080) if Go is installed
	@pids=$$(lsof -ti tcp:8080 -sTCP:LISTEN; lsof -ti tcp:3000 -sTCP:LISTEN; lsof -ti tcp:3001 -sTCP:LISTEN); \
	  if [ -n "$$pids" ]; then echo "Stopping old copy on 8080/3000/3001"; kill $$pids; sleep 2; fi
	@if command -v go >/dev/null; then \
		trap 'kill 0' EXIT; (cd backend && go run ./cmd/api) & cd frontend && pnpm dev; \
	else \
		echo "Go is not installed: starting in demo mode with dummy courses (brew install go for the real API)"; \
		cd frontend && NEXT_PUBLIC_MOCK=1 pnpm dev; \
	fi

mock: ## Run the apps in demo mode: fake login + dummy courses, no backend needed
	cd frontend && NEXT_PUBLIC_MOCK=1 pnpm dev

dev: ## Run admin (:3001) and student (:3000) apps
	cd frontend && pnpm dev

build: ## Build backend binary and both apps
	cd backend && go build -o bin/api ./cmd/api
	cd frontend && pnpm build

test: ## Go unit + integration tests
	cd backend && go test ./... -count=1

e2e: ## Playwright browser tests (apps + API must be running)
	cd frontend && pnpm --filter @lms/e2e test

up: ## Docker: full stack
	docker compose up -d --build

# ---- Deploy: API -> AWS server (systemd), web apps -> Vercel. Uses the `lms-deploy` command. ----

latest: ## Switch to main and get the newest code and packages
	git switch main
	git pull --ff-only origin main
	cd frontend && pnpm install --prefer-offline
	cd backend && go mod download

check: ## Build check (like CI): Go build, vet, tests + web typecheck and production build
	./scripts/check.sh

deploy: latest ## Newest main -> check -> push -> API to the server + web apps to Vercel
	@command -v lms-deploy >/dev/null || { echo "lms-deploy not found (deploy kit: ai-memory skill lms-server-deploy)"; exit 1; }
	lms-deploy

deploy-api: latest ## Same, API only
	@command -v lms-deploy >/dev/null || { echo "lms-deploy not found"; exit 1; }
	lms-deploy api

deploy-web: latest ## Same, web apps only
	@command -v lms-deploy >/dev/null || { echo "lms-deploy not found"; exit 1; }
	lms-deploy web

live: ## What is live: last deploys, API health, web pages
	@ssh lms-server 'tail -n 3 ~/lms-deployed.log; printf "API health: "; curl -s localhost:8080/healthz; echo'
	@for u in https://lms-student-neon.vercel.app/login https://lms-admin-ten-kohl.vercel.app/login; do \
		printf '%-46s %s\n' "$$u" "$$(curl -s -o /dev/null -m 20 -w '%{http_code}' $$u)"; done

.PHONY: help services db install migrate seed sqlc api gen proto run mock dev build test e2e up latest check deploy deploy-api deploy-web live
