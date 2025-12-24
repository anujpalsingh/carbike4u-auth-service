
FROM node:18

# Create app directory
WORKDIR /usr/src/authService

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 7000

# Start the service
# for prod
# CMD ["node", "index.js","dev"]
# for dev
CMD ["npm", "run", "dev"]