namespace DoAnTotNghiep.Common
{
    public enum ServiceResultStatus
    {
        Ok = 200,
        Created = 201,
        BadRequest = 400,
        Unauthorized = 401,
        Forbidden = 403,
        NotFound = 404,
        Conflict = 409,
        InternalServerError = 500
    }

    public class ServiceResult<T>
    {
        public bool Success { get; set; }
        public ServiceResultStatus Status { get; set; }
        public string Message { get; set; } = string.Empty;
        public T? Data { get; set; }
        public object? ErrorData { get; set; }

        public static ServiceResult<T> Ok(T data, string message = "") => new()
        {
            Success = true,
            Status = ServiceResultStatus.Ok,
            Message = message,
            Data = data
        };

        public static ServiceResult<T> Created(T data, string message = "") => new()
        {
            Success = true,
            Status = ServiceResultStatus.Created,
            Message = message,
            Data = data
        };

        public static ServiceResult<T> BadRequest(string message, object? errorData = null) => new()
        {
            Success = false,
            Status = ServiceResultStatus.BadRequest,
            Message = message,
            ErrorData = errorData
        };

        public static ServiceResult<T> Unauthorized(string message, object? errorData = null) => new()
        {
            Success = false,
            Status = ServiceResultStatus.Unauthorized,
            Message = message,
            ErrorData = errorData
        };

        public static ServiceResult<T> Forbidden(string message) => new()
        {
            Success = false,
            Status = ServiceResultStatus.Forbidden,
            Message = message
        };

        public static ServiceResult<T> NotFound(string message = "") => new()
        {
            Success = false,
            Status = ServiceResultStatus.NotFound,
            Message = message
        };

        public static ServiceResult<T> Conflict(string message) => new()
        {
            Success = false,
            Status = ServiceResultStatus.Conflict,
            Message = message
        };

        public static ServiceResult<T> ServerError(string message, object? errorData = null) => new()
        {
            Success = false,
            Status = ServiceResultStatus.InternalServerError,
            Message = message,
            ErrorData = errorData
        };
    }
}
