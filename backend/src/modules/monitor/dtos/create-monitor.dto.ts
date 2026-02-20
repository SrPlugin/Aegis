import { 
    IsString, IsUrl, IsInt, IsEnum, IsOptional, 
    IsObject, Min, Max, IsArray, IsBoolean 
  } from 'class-validator';
import { MonitorType } from '../enums/monitors-type.enum';
  
  export class CreateMonitorDto {
    @IsString()
    name: string;
  
    @IsUrl()
    url: string;
  
    @IsEnum(MonitorType)
    type: MonitorType;
  
    @IsInt()
    @Min(20) 
    interval: number;
  
    @IsInt()
    @Min(0)
    @Max(10)
    retries: number;
  
    @IsInt()
    @Min(20)
    retryInterval: number; 
  
    
    @IsOptional()
    @IsObject()
    config?: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
      headers?: Record<string, string>;
      body?: string;
      bodyEncoding?: 'json' | 'xml' | 'text';
      
      acceptedStatusCodes?: number[]; 
      timeout?: number; 
      
      ignoreTls?: boolean; 
      upsideDownMode?: boolean; 
      maxRedirects?: number;
  
      
      auth?: {
        method: 'none' | 'basic' | 'bearer';
        username?: string;
        password?: string;
        token?: string;
      };
    };
  
    @IsOptional()
    @IsString()
    description?: string;
  
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];
  }