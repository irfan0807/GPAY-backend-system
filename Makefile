# Payment System Backend Makefile

.PHONY: help install dev build test docker k8s clean

# Default target
help:
	@echo "Available commands:"
	@echo "  install     - Install dependencies"
	@echo "  dev         - Start development environment"
	@echo "  build       - Build all services"
	@echo "  test        - Run all tests"
	@echo "  test-unit   - Run unit tests only"
	@echo "  test-int    - Run integration tests only"
	@echo "  docker      - Build and start with Docker"
	@echo "  k8s         - Deploy to Kubernetes"
	@echo "  clean       - Clean up containers and volumes"
	@echo "  logs        - Show service logs"
	@echo "  health      - Check service health"

# Install dependencies
install:
	@echo "📦 Installing dependencies..."
	npm install
	@echo "✅ Dependencies installed successfully"

# Start development environment
dev:
	@echo "🔧 Starting development environment..."
	npm run dev

# Build all services
build:
	@echo "🏗️ Building all services..."
	npm run build:all
	@echo "✅ Build completed successfully"

# Run tests
test:
	@echo "🧪 Running all tests..."
	npm test

test-unit:
	@echo "🧪 Running unit tests..."
	npm run test -- --testPathPattern=unit

test-int:
	@echo "🧪 Running integration tests..."
	npm run test -- --testPathPattern=integration

# Docker operations
docker:
	@echo "🐳 Building and starting with Docker..."
	docker-compose build
	docker-compose up -d
	@echo "✅ Docker environment started"

docker-logs:
	docker-compose logs -f

docker-stop:
	docker-compose down

# Kubernetes operations
k8s:
	@echo "☸️ Deploying to Kubernetes..."
	kubectl apply -f k8s/
	@echo "✅ Kubernetes deployment completed"

k8s-status:
	kubectl get pods -n payment-system

k8s-logs:
	kubectl logs -f deployment/api-gateway -n payment-system

k8s-delete:
	kubectl delete namespace payment-system

# Database operations
migrate:
	@echo "🗄️ Running database migrations..."
	npm run migrate

seed:
	@echo "🌱 Seeding database with sample data..."
	npm run seed

# Monitoring and health checks
health:
	@echo "🏥 Checking service health..."
	@curl -f http://localhost:3000/health || echo "❌ API Gateway unhealthy"
	@curl -f http://localhost:3002/health || echo "❌ User Service unhealthy"
	@curl -f http://localhost:3004/health || echo "❌ Payment Service unhealthy"
	@curl -f http://localhost:3006/health || echo "❌ Notification Service unhealthy"

logs:
	@echo "📋 Showing service logs..."
	tail -f logs/combined.log

# Cleanup
clean:
	@echo "🧹 Cleaning up..."
	docker-compose down -v
	docker system prune -f
	rm -rf logs/*.log
	@echo "✅ Cleanup completed"

# Quality checks
lint:
	@echo "🔍 Running linter..."
	npx eslint services/ shared/ --ext .ts

format:
	@echo "✨ Formatting code..."
	npx prettier --write "services/**/*.ts" "shared/**/*.ts"

# Security scanning
security-scan:
	@echo "🔒 Running security scan..."
	npm audit
	npx snyk test

# Load testing
load-test:
	@echo "⚡ Running load tests..."
	npx artillery run tests/load/payment-load-test.yml

# Backup operations
backup-db:
	@echo "💾 Creating database backup..."
	docker exec mongodb-primary mongodump --out /backup/$(shell date +%Y%m%d_%H%M%S)

restore-db:
	@echo "🔄 Restoring database from backup..."
	@read -p "Enter backup directory name: " backup_dir; \
	docker exec mongodb-primary mongorestore /backup/$$backup_dir

# Environment setup
setup-env:
	@echo "⚙️ Setting up environment..."
	cp .env.example .env
	@echo "✅ Please update .env with your configuration"

# Documentation
docs:
	@echo "📚 Generating documentation..."
	npx typedoc --out docs/api services/ shared/
	@echo "✅ Documentation generated in docs/api"

# Version and release
version:
	@echo "📋 Current version information:"
	@cat package.json | grep version
	@echo "Git commit: $(shell git rev-parse --short HEAD)"
	@echo "Build date: $(shell date)"

release:
	@echo "🚀 Creating release..."
	npm version patch
	git push origin main --tags
	@echo "✅ Release created successfully"