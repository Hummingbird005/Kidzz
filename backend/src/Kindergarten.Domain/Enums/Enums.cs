namespace Kindergarten.Domain.Enums;

public enum ContentStatus { Draft = 0, Published = 1, Archived = 2 }
public enum ApprovalStatus { Pending = 0, Approved = 1, Rejected = 2 }
public enum MediaKind { Image = 0, Video = 1, Document = 2 }
public enum GalleryVisibility { Public = 0, Staff = 1, Restricted = 2 }
public enum ConsentScope { PrivateOnly = 0, PublicWebsite = 1 }
public enum Mascot { Bee = 0, Butterfly = 1, Ladybug = 2, Bunny = 3, Bear = 4 }
public enum StaffRole { Educator = 0, Assistant = 1 }
public enum VideoProvider { File = 0, YouTube = 1, Vimeo = 2 }
