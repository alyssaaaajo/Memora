using System.Net;
using System.Text.Json;

namespace Memora.Services
{
    public class DictionaryService : IDictionaryService
    {
        private readonly HttpClient _httpClient;

        public DictionaryService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public async Task<string?> GetDefinitionAsync(string word)
        {
            var url =
                "https://api.dictionaryapi.dev/api/v2/entries/en/"
                + Uri.EscapeDataString(word.Trim().ToLowerInvariant());

            var response = await _httpClient.GetAsync(url);

            if (response.StatusCode == HttpStatusCode.NotFound)
            {
                return null;
            }

            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();

            using var document = JsonDocument.Parse(json);

            foreach (var entry in document.RootElement.EnumerateArray())
            {
                foreach (var meaning in entry
                    .GetProperty("meanings").EnumerateArray())
                {
                    foreach (var definition in meaning
                        .GetProperty("definitions").EnumerateArray())
                    {
                        var text = definition
                            .GetProperty("definition").GetString();

                        if (!string.IsNullOrWhiteSpace(text))
                        {
                            return text;
                        }
                    }
                }
            }

            return null;
        }
    }
}