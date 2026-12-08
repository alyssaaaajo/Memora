using System.ComponentModel.DataAnnotations;

namespace Memora.DTOs
{
    public class ExplainFlashcardRequest
    {
        [Required]
        [MaxLength(500)]
        public string Term { get; set; } = string.Empty;

        [Required]
        [MaxLength(5000)]
        public string Definition { get; set; } = string.Empty;
    }
}