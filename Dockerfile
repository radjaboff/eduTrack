# 1-bosqich: Maven yordamida Spring Boot JAR yig'ish
FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

COPY src/ src/
RUN ./mvnw -B package -DskipTests

# 2-bosqich: Yengil JRE runtime konteyneri
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

RUN addgroup -S edutrack && adduser -S edutrack -G edutrack \
    && mkdir -p /app/uploads \
    && chown -R edutrack:edutrack /app

COPY --from=build /app/target/*.jar app.jar
USER edutrack

EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=prod
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
