namespace Memora.Services
{
    public interface IDictionaryService
    {
        Task<string?> GetDefinitionAsync(string word);
    }
}