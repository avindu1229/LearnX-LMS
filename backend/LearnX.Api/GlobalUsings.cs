// These "using" lines work in every file of the project, so we do not repeat them at the top of each file.
global using Dapper; // runs SQL and turns rows into C# objects
global using LearnX.Api.Common.Security; // roles and "who is signed in"
global using LearnX.Api.Common.Web; // error answers, paging and text helpers
global using Microsoft.AspNetCore.Authorization; // [Authorize]
global using Microsoft.AspNetCore.Mvc; // controllers
global using Npgsql; // PostgreSQL connection
