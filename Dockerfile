FROM python:3.13-alpine
WORKDIR /app
RUN adduser -D -u 1000 clock && mkdir /data && chown clock /data
COPY server.py ./
COPY static ./static
ENV EXAMCLOCK_DATA=/data/exam.json
USER clock
EXPOSE 8080
CMD ["python3", "server.py"]
