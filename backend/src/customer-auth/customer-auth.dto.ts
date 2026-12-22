import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CustomerLoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}

export class CustomerRegisterDto extends CustomerLoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 80)
  @Matches(/^\S(?:.*\S)?$/u, { message: 'Please enter your name.' })
  name!: string;

  @IsString()
  @Length(15, 128, { message: 'Use a password with 15 to 128 characters.' })
  @Matches(/\S/u, { message: 'Your password cannot contain only spaces.' })
  declare password: string;
}
