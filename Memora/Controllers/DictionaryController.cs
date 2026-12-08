using Microsoft.AspNetCore.Mvc;
using Memora.Services;
using System.Text.Json;

namespace Memora.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DictionaryController : ControllerBase
    {
        private readonly IDictionaryService _dictionaryService;

        public DictionaryController(
            IDictionaryService dictionaryService)
        {
            _dictionaryService = dictionaryService;
        }

        [HttpGet]
        public async Task<IActionResult> GetDefinition(
            [FromQuery] string? word)
        {
            if (string.IsNullOrWhiteSpace(word))
            {
                return BadRequest(new
                {
                    message = "Please enter a word."
                });
            }

            if (word.Length > 100)
            {
                return BadRequest(new
                {
                    message = "The entered word is too long."
                });
            }

            try
            {
                var definition = await _dictionaryService
                    .GetDefinitionAsync(word);

                if (string.IsNullOrWhiteSpace(definition))
                {
                    return NotFound(new
                    {
                        message = "No definition found."
                    });
                }

                return Ok(new
                {
                    word = word.Trim(),
                    definition = definition
                });
            }
            catch (Exception ex) when (
                ex is HttpRequestException ||
                ex is TaskCanceledException ||
                ex is JsonException ||
                ex is KeyNotFoundException ||
                ex is InvalidOperationException)
            {
                return StatusCode(502, new
                {
                    message = "Dictionary service is unavailable."
                });
            }
        }
    }
}