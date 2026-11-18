import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateJobAlertSettingsDto {
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  targetSkills: string[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  jobSearchKeywords?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  jobSearchLocation?: string;
}
