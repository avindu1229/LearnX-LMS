FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY LearnX.Api.csproj ./
RUN dotnet restore LearnX.Api.csproj
COPY . .
RUN dotnet publish LearnX.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
# Folders for login-cookie keys and uploaded files (Docker volumes), writable by the app user.
RUN mkdir -p /app/keys /app/storage && chown $APP_UID /app/keys /app/storage
# Run as the image's built-in non-root user (least privilege).
USER $APP_UID
ENTRYPOINT ["dotnet", "LearnX.Api.dll"]
