import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { InvoiceEntity } from './invoice.entity';

@Injectable()
export class InvoicesService {
  constructor(@InjectRepository(InvoiceEntity) private readonly repo: Repository<InvoiceEntity>) {}

  findAll() {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const invoice = await this.repo.findOne({ where: { id } });
    if (!invoice) throw new NotFoundException(`Invoice ${id} not found`);
    return invoice;
  }

  create(dto: CreateInvoiceDto) {
    return this.repo.save(this.repo.create({ internalNotes: null, ...dto }));
  }

  async update(id: number, dto: UpdateInvoiceDto) {
    const invoice = await this.findOne(id);
    return this.repo.save(Object.assign(invoice, dto));
  }

  async remove(id: number) {
    const invoice = await this.findOne(id);
    await this.repo.remove(invoice);
    return { deleted: true };
  }
}
