# Build stage: Maven compiles the code and packages it into one runnable .jar
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

# Run stage: only the Java runtime and the .jar
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Run as a non-root user (SECURITY finding 6): a compromised process cannot change the image.
RUN groupadd --system app && useradd --system --gid app app
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
