FROM openjdk:17-alpine

COPY /build/libs/essp-0.0.1-SNAPSHOT.jar /home/essp-0.0.1-SNAPSHOT.jar

RUN echo "America/New_York" > /etc/timezone
ENV spring.profiles.active="default"
CMD ["java","-jar", "-XX:+UseG1GC", "-Xms7000m","-Xmx7000m", "/home/essp-0.0.1-SNAPSHOT.jar"]