import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class StartPublishDemoDto {
  @IsString()
  @MaxLength(120)
  draftId!: string;

  @IsString()
  @MaxLength(120)
  title!: string;

  @IsString()
  @MaxLength(5000)
  body!: string;

  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  tags: string[] = [];

  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(9)
  images!: string[];

  @IsString()
  @MaxLength(40)
  platform!: string;

  @IsOptional()
  @IsBoolean()
  autoPublish?: boolean;
}
