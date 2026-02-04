# Contributing to agent-did-server

Thank you for your interest in contributing to agent-did-server! This document provides guidelines and instructions for contributing.

## Code of Conduct

Be respectful and constructive in all interactions. We're building tools for the future of decentralized identity together.

## How to Contribute

### Reporting Bugs

Open an issue on GitHub with:
- Clear description of the bug
- Steps to reproduce
- Expected vs actual behavior
- Environment details (Node version, OS, database adapter)
- Code samples if applicable

### Suggesting Features

Open an issue with:
- Clear description of the feature
- Use case and motivation
- Proposed implementation approach (optional)
- Examples of how it would be used

### Contributing Code

1. **Fork the repository**
   ```bash
   git clone https://github.com/dantber/agent-did-server.git
   cd agent-did-server
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

4. **Make your changes**
   - Follow existing code style
   - Add tests for new functionality
   - Update documentation as needed

5. **Run tests**
   ```bash
   npm test
   npm run lint
   ```

6. **Commit your changes**
   ```bash
   git commit -m "feat: add new feature"
   ```

   Use conventional commits:
   - `feat:` New feature
   - `fix:` Bug fix
   - `docs:` Documentation changes
   - `test:` Test changes
   - `refactor:` Code refactoring
   - `chore:` Maintenance tasks

7. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

   Create a pull request on GitHub with:
   - Clear description of changes
   - Link to related issues
   - Screenshots (if UI changes)

## Development Guidelines

### Code Style

- Use TypeScript
- Follow existing code formatting
- Use meaningful variable names
- Add JSDoc comments for public APIs
- Keep functions small and focused

### Testing

- Write tests for all new features
- Maintain or improve code coverage
- Test edge cases and error conditions
- Use descriptive test names

### Documentation

- Update README.md if adding features
- Add JSDoc comments to public APIs
- Update relevant guides in docs/
- Add examples if applicable

### Database Adapters

When contributing a new adapter:

1. Implement the `ChallengeAdapter` interface
2. Add comprehensive tests
3. Document setup requirements
4. Add example usage
5. Update docs/ADAPTERS.md

## Pull Request Process

1. Ensure all tests pass
2. Update documentation
3. Add changelog entry
4. Request review from maintainers
5. Address feedback
6. Maintainers will merge when approved

## Setting Up Development Environment

### Prerequisites

- Node.js 18+
- npm or yarn
- Git

### Optional (for adapter development)

- Docker (for running databases locally)
- PostgreSQL client
- Redis client
- SQLite3

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### Running Examples

```bash
# Basic server
npm run dev

# Custom routes example
tsx examples/custom-routes.ts
```

## Project Structure

```
agent-did-server/
├── src/
│   ├── index.ts           # Main exports
│   ├── server.ts          # Standalone server
│   ├── types.ts           # TypeScript types
│   ├── adapters/          # Database adapters
│   ├── routes/            # Express routes
│   ├── middleware/        # Middleware
│   ├── jwt/               # JWT utilities
│   └── crypto/            # Signature verification
├── tests/                 # Test files
├── examples/              # Usage examples
├── docs/                  # Documentation
└── package.json
```

## Questions?

Open an issue or discussion on GitHub if you have questions about contributing.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
