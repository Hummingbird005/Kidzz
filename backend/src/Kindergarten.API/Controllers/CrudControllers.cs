using Kindergarten.Application.Common;
using Kindergarten.Application.Modules;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Rules;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Kindergarten.API.Controllers;

public abstract class CrudController<TService, TEntity, TInput, TDto>(TService service) : ControllerBase
    where TEntity : Entity, new()
    where TService : CrudService<TEntity, TInput, TDto>
{
    protected TService Service => service;

    [HttpGet]
    public Task<PagedResult<TDto>> List([FromQuery] ListQuery query, CancellationToken ct) => service.ListAsync(query, ct);

    [HttpGet("{id:int}")]
    public Task<TDto> Get(int id, CancellationToken ct) => service.GetAsync(id, ct);

    [HttpPost]
    public Task<TDto> Create(TInput input, CancellationToken ct) => service.CreateAsync(input, ct);

    [HttpPut("{id:int}")]
    public Task<TDto> Update(int id, TInput input, CancellationToken ct) => service.UpdateAsync(id, input, ct);

    [HttpDelete("{id:int}"), Authorize(Policy = Permissions.Delete)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}

[ApiController, Route("api/v1/admin/groups"), Authorize(Policy = Permissions.Groups)]
public sealed class AdminGroupsController(GroupService s) : CrudController<GroupService, Group, GroupInput, GroupAdminDto>(s);

[ApiController, Route("api/v1/admin/educators"), Authorize(Policy = Permissions.Groups)]
public sealed class AdminEducatorsController(EducatorService s) : CrudController<EducatorService, Educator, EducatorInput, EducatorDto>(s);

[ApiController, Route("api/v1/admin/announcements"), Authorize(Policy = Permissions.Announcements)]
public sealed class AdminAnnouncementsController(AnnouncementService s) : CrudController<AnnouncementService, Announcement, AnnouncementInput, AnnouncementAdminDto>(s);

[ApiController, Route("api/v1/admin/schedules"), Authorize(Policy = Permissions.Schedules)]
public sealed class AdminSchedulesController(ScheduleService s) : CrudController<ScheduleService, DailySchedule, ScheduleInput, ScheduleAdminDto>(s);

[ApiController, Route("api/v1/admin/schedule-activities"), Authorize(Policy = Permissions.Schedules)]
public sealed class AdminScheduleActivitiesController(ScheduleActivityService s)
    : CrudController<ScheduleActivityService, ScheduleActivity, ScheduleActivityInput, ScheduleActivityDto>(s)
{
    [HttpPut("order/{scheduleId:int}")]
    public async Task<IActionResult> Reorder(int scheduleId, int[] ids, CancellationToken ct)
    {
        await Service.ReorderAsync(scheduleId, ids, ct);
        return NoContent();
    }
}

[ApiController, Route("api/v1/admin/categories"), Authorize(Policy = Permissions.Curriculum)]
public sealed class AdminCategoriesController(CategoryService s) : CrudController<CategoryService, EducationalCategory, CategoryInput, CategoryDto>(s);

[ApiController, Route("api/v1/admin/programs"), Authorize(Policy = Permissions.Curriculum)]
public sealed class AdminProgramsController(ProgramService s) : CrudController<ProgramService, EducationalProgram, ProgramInput, ProgramAdminDto>(s);

[ApiController, Route("api/v1/admin/activities"), Authorize(Policy = Permissions.Curriculum)]
public sealed class AdminActivitiesController(ActivityService s) : CrudController<ActivityService, EducationalActivity, ActivityInput, ActivityDto>(s);

[ApiController, Route("api/v1/admin/events"), Authorize(Policy = Permissions.Events)]
public sealed class AdminEventsController(EventService s) : CrudController<EventService, Event, EventInput, EventAdminDto>(s);

[ApiController, Route("api/v1/admin/documents"), Authorize(Policy = Permissions.Documents)]
public sealed class AdminDocumentsController(DocumentService s) : CrudController<DocumentService, Document, DocumentInput, DocumentDto>(s);

[ApiController, Route("api/v1/admin/consents"), Authorize(Policy = Permissions.Approve)]
public sealed class AdminConsentsController(ConsentService s) : CrudController<ConsentService, MediaConsent, ConsentInput, ConsentDto>(s);

[ApiController, Route("api/v1/admin/galleries"), Authorize(Policy = Permissions.Galleries)]
public sealed class AdminGalleriesController(GalleryService s) : CrudController<GalleryService, Gallery, GalleryInput, GalleryAdminDto>(s)
{
    public sealed record CaptionRequest(string Caption);

    [HttpGet("{id:int}/media")]
    public Task<GalleryContentDto> Media(int id, CancellationToken ct) => Service.ContentAsync(id, ct);

    [HttpPost("{id:int}/media")]
    public async Task<IActionResult> AddImages(int id, int[] mediaIds, CancellationToken ct)
    {
        await Service.AddImagesAsync(id, mediaIds, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/media/order")]
    public async Task<IActionResult> Reorder(int id, int[] itemIds, CancellationToken ct)
    {
        await Service.ReorderAsync(id, itemIds, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/media/{itemId:int}")]
    public async Task<IActionResult> Caption(int id, int itemId, CaptionRequest request, CancellationToken ct)
    {
        await Service.SetCaptionAsync(id, itemId, request.Caption ?? "", ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/media/{itemId:int}")]
    public async Task<IActionResult> RemoveImage(int id, int itemId, CancellationToken ct)
    {
        await Service.RemoveImageAsync(id, itemId, ct);
        return NoContent();
    }

    [HttpPost("{id:int}/videos")]
    public async Task<IActionResult> AddVideo(int id, AddVideoInput input, CancellationToken ct)
    {
        await Service.AddVideoAsync(id, input, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/videos/{videoId:int}")]
    public async Task<IActionResult> RemoveVideo(int id, int videoId, CancellationToken ct)
    {
        await Service.RemoveVideoAsync(id, videoId, ct);
        return NoContent();
    }
}
