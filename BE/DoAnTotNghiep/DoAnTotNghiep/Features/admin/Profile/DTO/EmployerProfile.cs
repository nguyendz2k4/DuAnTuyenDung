using AutoMapper;
using DoAnTotNghiep.Models;

namespace DoAnTotNghiep.Features.admin.Profile.DTO
{
    public class EmployerProfile : AutoMapper.Profile
    {
        public EmployerProfile()
        {
            CreateMap<UpdateEmployerProfileDto, Employer>()
                .ForMember(dest => dest.EmployerId, opt => opt.Ignore())
                .ForMember(dest => dest.UserId, opt => opt.Ignore())
                .ForMember(dest => dest.IndustryId, opt => opt.Ignore())
                .ForAllMembers(opt => opt.Condition(
                    (src, dest, srcMember) => srcMember != null));
        }
    }
}
