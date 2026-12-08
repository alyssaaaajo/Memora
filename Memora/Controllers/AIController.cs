using Microsoft.AspNetCore.Mvc;
using FirebaseAdmin.Auth;
using Memora.DTOs;
using Memora.Services;

namespace Memora.Controllers
{
    [ApiController]
    [Route("api/ai")]
    public class AIController : ControllerBase
    {
        private readonly GeminiService _geminiService;
        private readonly ILogger<AIController> _logger;

        public AIController(
            GeminiService geminiService,
            ILogger<AIController> logger)
        {
            _geminiService = geminiService;
            _logger = logger;
        }

        [HttpPost("explain")]
        public async Task<IActionResult> ExplainFlashcard(
            [FromBody] ExplainFlashcardRequest request)
        {
            var authorization =
                Request.Headers["Authorization"].ToString();

            if (!authorization.StartsWith(
                "Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                return Unauthorized(new
                {
                    message = "Please log in first."
                });
            }

            var token = authorization.Substring(7).Trim();

            if (string.IsNullOrWhiteSpace(token))
            {
                return Unauthorized();
            }

            try
            {
                await FirebaseAuth.DefaultInstance
                    .VerifyIdTokenAsync(token);
            }
            catch (FirebaseAuthException)
            {
                return Unauthorized(new
                {
                    message = "Invalid or expired login token."
                });
            }

            try
            {
                var explanation =
                    await _geminiService.ExplainFlashcardAsync(
                        request.Term,
                        request.Definition);

                return Ok(new
                {
                    explanation = explanation
                });
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(
                    "Gemini request failed. Status: {Status}",
                    ex.Message);

                return StatusCode(502, new
                {
                    message = "Unable to connect to Gemini. Please try again."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    "AI explanation failed: {ErrorType}",
                    ex.GetType().Name);

                return StatusCode(500, new
                {
                    message = "Unable to generate an explanation."
                });
            }
        }
    }
}